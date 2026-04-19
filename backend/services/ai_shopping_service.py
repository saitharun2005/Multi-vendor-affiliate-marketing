"""
AI shopping orchestration service.

This service powers a filter-first shopping chat flow:
1. Search local DB first
2. Relax filters when needed
3. Fallback to web search extractors when DB has no results
4. Build a deterministic assistant response if LLM is unavailable
"""

import asyncio
import hashlib
import logging
from copy import deepcopy
from dataclasses import dataclass
from datetime import datetime
from typing import Any, Dict, List, Optional, Sequence, Tuple
from cachetools import TTLCache

from models import Platform, ProductData
from services.product_fingerprint import ProductFingerprint
from services.ai_service import AIService
from extractors import (
    AmazonExtractor,
    FlipkartExtractor,
    MyntraExtractor,
    AjioExtractor,
    MeeshoExtractor,
    JioMartExtractor,
    CromaExtractor,
    RelianceDigitalExtractor,
    TataCliqExtractor,
    NykaaExtractor,
)


SEARCH_EXTRACTORS = [
    AmazonExtractor(),
    FlipkartExtractor(),
    MyntraExtractor(),
    AjioExtractor(),
    MeeshoExtractor(),
    JioMartExtractor(),
    CromaExtractor(),
    RelianceDigitalExtractor(),
    TataCliqExtractor(),
    NykaaExtractor(),
]

logger = logging.getLogger(__name__)


CATEGORY_KEYWORDS: Dict[str, Sequence[str]] = {
    "electronics": ("mobile", "phone", "iphone", "laptop", "tablet", "earbuds", "headphone", "tv", "camera"),
    "fashion": ("shirt", "tshirt", "jeans", "shoes", "sneaker", "dress", "kurta", "saree", "jacket"),
    "beauty": ("skincare", "makeup", "lipstick", "serum", "cream", "perfume", "shampoo"),
    "appliances": ("fridge", "refrigerator", "washing machine", "ac", "air conditioner", "microwave"),
    "home": ("sofa", "table", "chair", "mattress", "bed", "curtain", "cookware", "kitchen"),
    "sports": ("cricket", "football", "badminton", "gym", "fitness", "yoga"),
}


@dataclass
class ChatFilters:
    query: str
    category: Optional[str] = None
    brand: Optional[str] = None
    min_price: Optional[float] = None
    max_price: Optional[float] = None
    limit: int = 8
    strict_filters: bool = False
    allow_web_fallback: bool = True


class AIShoppingService:
    _CHAT_CACHE: TTLCache = TTLCache(maxsize=300, ttl=180)
    _OPTIONS_CACHE: TTLCache = TTLCache(maxsize=1, ttl=600)
    _VALID_PLATFORMS = {p.value for p in Platform if p != Platform.UNKNOWN}
    _PLATFORM_ALIASES = {
        "reliance_digital": Platform.RELIANCE_DIGITAL.value,
        "reliance digital": Platform.RELIANCE_DIGITAL.value,
        "reliance": Platform.RELIANCE_DIGITAL.value,
        "tata cliq": Platform.TATA_CLIQ.value,
        "tata-cliq": Platform.TATA_CLIQ.value,
        "tata_cliq": Platform.TATA_CLIQ.value,
    }

    @staticmethod
    def _clean_text(value: Optional[str]) -> str:
        if not value:
            return ""
        return " ".join(value.strip().lower().split())

    @staticmethod
    def _parse_price(value: Any) -> Optional[float]:
        if value is None:
            return None
        if isinstance(value, (int, float)):
            return float(value)
        text = str(value).replace(",", "").strip()
        try:
            return float(text)
        except ValueError:
            return None

    @staticmethod
    def _infer_category(query: str) -> Optional[str]:
        q = AIShoppingService._clean_text(query)
        if not q:
            return None
        for category, words in CATEGORY_KEYWORDS.items():
            if any(word in q for word in words):
                return category
        return None

    @staticmethod
    def _build_query(filters: ChatFilters) -> str:
        parts: List[str] = []
        if filters.brand:
            parts.append(filters.brand)
        if filters.query:
            parts.append(filters.query)
        if filters.category and filters.category not in " ".join(parts).lower():
            parts.append(filters.category)
        return " ".join([p for p in parts if p]).strip()

    @staticmethod
    def _cache_key(payload: Dict[str, Any]) -> str:
        normalized = {
            "query": AIShoppingService._clean_text(payload.get("query")),
            "category": AIShoppingService._clean_text(payload.get("category")),
            "brand": AIShoppingService._clean_text(payload.get("brand")),
            "min_price": AIShoppingService._parse_price(payload.get("min_price")),
            "max_price": AIShoppingService._parse_price(payload.get("max_price")),
            "limit": int(payload.get("limit") or 8),
            "strict_filters": bool(payload.get("strict_filters", False)),
            "allow_web_fallback": bool(payload.get("allow_web_fallback", True)),
        }
        base = "|".join([f"{k}:{normalized[k]}" for k in sorted(normalized.keys())])
        return hashlib.md5(base.encode("utf-8")).hexdigest()

    @staticmethod
    def _normalize_platform(platform_value: Any, allow_unknown: bool = False) -> Optional[str]:
        if isinstance(platform_value, Platform):
            candidate = platform_value.value
        else:
            candidate = AIShoppingService._clean_text(str(platform_value or ""))

        if not candidate:
            return Platform.UNKNOWN.value if allow_unknown else None

        if candidate in AIShoppingService._VALID_PLATFORMS:
            return candidate

        alias = AIShoppingService._PLATFORM_ALIASES.get(candidate)
        if alias:
            return alias

        collapsed = candidate.replace(" ", "").replace("-", "").replace("_", "")
        if collapsed in AIShoppingService._VALID_PLATFORMS:
            return collapsed

        alias = AIShoppingService._PLATFORM_ALIASES.get(collapsed)
        if alias:
            return alias

        return Platform.UNKNOWN.value if allow_unknown else None

    @staticmethod
    def _apply_price_filter(price: Optional[float], min_price: Optional[float], max_price: Optional[float]) -> bool:
        if price is None:
            return False
        if min_price is not None and price < min_price:
            return False
        if max_price is not None and price > max_price:
            return False
        return True

    @staticmethod
    def _extract_best_store(product: Dict[str, Any]) -> Tuple[Optional[Dict[str, Any]], Optional[float]]:
        stores = product.get("product_stores") or []
        best_store: Optional[Dict[str, Any]] = None
        best_price: Optional[float] = None
        for store in stores:
            price = AIShoppingService._parse_price(store.get("current_price"))
            if price is None:
                continue
            if best_price is None or price < best_price:
                best_price = price
                best_store = store
        return best_store, best_price

    @staticmethod
    def _score_product(query: str, title: str, brand: Optional[str], category: Optional[str], product: Dict[str, Any]) -> float:
        score = ProductFingerprint.calculate_similarity(query or "", title or "")
        title_norm = AIShoppingService._clean_text(title)
        brand_norm = AIShoppingService._clean_text(brand)
        category_norm = AIShoppingService._clean_text(category)

        if brand_norm and brand_norm in title_norm:
            score += 0.15
        if category_norm and category_norm in title_norm:
            score += 0.05

        db_brand = AIShoppingService._clean_text(product.get("brand"))
        if brand_norm and db_brand and brand_norm in db_brand:
            score += 0.1

        db_category = AIShoppingService._clean_text(product.get("category"))
        if category_norm and db_category and category_norm in db_category:
            score += 0.1

        return min(score, 1.0)

    @staticmethod
    def _to_deal_from_db(product: Dict[str, Any], best_store: Optional[Dict[str, Any]], best_price: Optional[float], score: float, source: str) -> Dict[str, Any]:
        store_url = (best_store or {}).get("url", "")
        store_platform = (best_store or {}).get("platform", "unknown")
        return {
            "id": product.get("id"),
            "title": product.get("title", "Unknown Product"),
            "price": str(int(best_price)) if isinstance(best_price, (int, float)) else "Price N/A",
            "profit_link": store_url,
            "original_link": store_url,
            "image_url": product.get("primary_image", ""),
            "platform": store_platform,
            "merchant_url": store_platform,
            "is_premium": False,
            "source": source,
            "match_score": round(score, 3),
        }

    @staticmethod
    def _to_deal_from_web(product: ProductData, score: float) -> Dict[str, Any]:
        price_value = AIShoppingService._parse_price(product.price)
        store = AIShoppingService._normalize_platform(product.store, allow_unknown=True) or Platform.UNKNOWN.value
        digest = hashlib.md5((product.url or product.title).encode("utf-8")).hexdigest()[:12]
        return {
            "id": f"web-{store}-{digest}",
            "title": product.title,
            "price": str(int(price_value)) if isinstance(price_value, (int, float)) else "Price N/A",
            "profit_link": product.url,
            "original_link": product.url,
            "image_url": product.image,
            "platform": store,
            "merchant_url": store,
            "is_premium": False,
            "source": "web",
            "match_score": round(score, 3),
        }

    @staticmethod
    async def _search_database(supabase: Any, filters: ChatFilters, source: str = "database") -> List[Dict[str, Any]]:
        query_builder = supabase.table("products").select("*, product_stores(*)")

        normalized_query = ProductFingerprint.normalize_title(filters.query) if filters.query else ""
        if normalized_query:
            query_builder = query_builder.ilike("normalized_title", f"%{normalized_query}%")

        if filters.category:
            query_builder = query_builder.ilike("category", f"%{filters.category.lower()}%")

        if filters.brand:
            query_builder = query_builder.ilike("brand", f"%{filters.brand}%")

        result = query_builder.limit(max(filters.limit * 5, 20)).execute()
        rows = result.data or []

        scored: List[Tuple[float, Dict[str, Any]]] = []
        for row in rows:
            best_store, best_price = AIShoppingService._extract_best_store(row)
            if not AIShoppingService._apply_price_filter(best_price, filters.min_price, filters.max_price):
                continue
            score = AIShoppingService._score_product(
                query=filters.query,
                title=row.get("title", ""),
                brand=filters.brand,
                category=filters.category,
                product=row,
            )
            scored.append((score, AIShoppingService._to_deal_from_db(row, best_store, best_price, score, source)))

        scored.sort(
            key=lambda item: (
                -item[0],
                AIShoppingService._parse_price(item[1].get("price")) or 10**12,
            )
        )

        return [deal for _, deal in scored[: filters.limit]]

    @staticmethod
    def _relax_filters(filters: ChatFilters) -> Optional[ChatFilters]:
        if filters.strict_filters:
            return None

        relaxed = ChatFilters(
            query=filters.query,
            category=filters.category,
            brand=filters.brand,
            min_price=filters.min_price,
            max_price=filters.max_price,
            limit=filters.limit,
            strict_filters=True,
            allow_web_fallback=filters.allow_web_fallback,
        )

        changed = False

        # First relax price range by 20%
        if relaxed.min_price is not None or relaxed.max_price is not None:
            if relaxed.min_price is not None:
                relaxed.min_price = max(0, round(relaxed.min_price * 0.8, 2))
            if relaxed.max_price is not None:
                relaxed.max_price = round(relaxed.max_price * 1.2, 2)
            changed = True

        # Then drop brand if still strict on brand
        if relaxed.brand:
            relaxed.brand = None
            changed = True

        return relaxed if changed else None

    @staticmethod
    def _match_category(title: str, category: Optional[str]) -> bool:
        if not category:
            return True
        title_norm = AIShoppingService._clean_text(title)
        category_norm = AIShoppingService._clean_text(category)
        if category_norm in title_norm:
            return True

        keywords = CATEGORY_KEYWORDS.get(category_norm)
        if not keywords:
            return True
        return any(word in title_norm for word in keywords)

    @staticmethod
    async def _search_web(filters: ChatFilters) -> List[Dict[str, Any]]:
        if not filters.allow_web_fallback:
            return []

        query = AIShoppingService._build_query(filters)
        if not query:
            return []

        async def run_search(extractor: Any) -> List[ProductData]:
            try:
                results = await asyncio.wait_for(asyncio.to_thread(extractor.search, query), timeout=7.0)
                return results or []
            except Exception:
                return []

        all_results = await asyncio.gather(*[run_search(ext) for ext in SEARCH_EXTRACTORS])
        merged: List[ProductData] = []
        seen_urls: set[str] = set()
        for batch in all_results:
            for item in batch:
                url_key = (item.url or "").strip().lower()
                if not url_key or url_key in seen_urls:
                    continue
                seen_urls.add(url_key)
                merged.append(item)

        query_norm = ProductFingerprint.normalize_title(query)
        brand_norm = AIShoppingService._clean_text(filters.brand)

        scored: List[Tuple[float, Dict[str, Any]]] = []
        for item in merged:
            if not item.title:
                continue
            price_value = AIShoppingService._parse_price(item.price)

            if price_value is not None and not AIShoppingService._apply_price_filter(price_value, filters.min_price, filters.max_price):
                continue
            if not AIShoppingService._match_category(item.title, filters.category):
                continue
            if brand_norm and brand_norm not in AIShoppingService._clean_text(item.title):
                continue

            score = ProductFingerprint.calculate_similarity(query_norm, item.title)
            if brand_norm and brand_norm in AIShoppingService._clean_text(item.title):
                score += 0.15
            if filters.category and AIShoppingService._match_category(item.title, filters.category):
                score += 0.05
            score = min(score, 1.0)
            scored.append((score, AIShoppingService._to_deal_from_web(item, score)))

        scored.sort(
            key=lambda item: (
                -item[0],
                AIShoppingService._parse_price(item[1].get("price")) or 10**12,
            )
        )
        return [deal for _, deal in scored[: filters.limit]]

    @staticmethod
    def _build_context(products: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        context: List[Dict[str, Any]] = []
        for deal in products[:5]:
            context.append(
                {
                    "title": deal.get("title"),
                    "price": deal.get("price"),
                    "platform": deal.get("platform"),
                    "source": deal.get("source"),
                }
            )
        return context

    @staticmethod
    def _build_suggestions(filters: ChatFilters, result_count: int, source: str) -> List[str]:
        suggestions: List[str] = []
        if result_count == 0:
            suggestions.append("Try removing brand filter for broader results.")
            suggestions.append("Increase your max budget by 10-20% to unlock more products.")
            suggestions.append("Use a specific model keyword like 'iPhone 15' or 'Galaxy S24'.")
            return suggestions

        if filters.max_price is not None:
            suggestions.append("Tap 'Cheaper' to sort by lowest price first.")
        suggestions.append("Open result cards to compare platform prices.")
        if source == "web":
            suggestions.append("These are web fallback matches and may change quickly.")
        return suggestions

    @staticmethod
    async def _build_response_text(query: str, filters: ChatFilters, products: List[Dict[str, Any]], source: str) -> str:
        context = AIShoppingService._build_context(products)
        system_hint = (
            f"Search source: {source}. "
            f"Filters: category={filters.category}, brand={filters.brand}, "
            f"min_price={filters.min_price}, max_price={filters.max_price}."
        )
        response = await AIService.chat_with_context(
            query=f"{query}\n\n{system_hint}",
            products_context=context,
        )
        return response

    @staticmethod
    async def _cache_web_results(supabase: Any, products: List[Dict[str, Any]]) -> None:
        # Cache only top 3 fallback records to avoid noisy writes.
        for item in products[:3]:
            try:
                title = item.get("title")
                image = item.get("image_url")
                if not title or not image:
                    continue

                normalized_platform = AIShoppingService._normalize_platform(item.get("platform"))
                if not normalized_platform:
                    logger.warning("Skipping cached web product due to invalid platform: %s", item.get("platform"))
                    continue

                fingerprint = ProductFingerprint.generate_fingerprint(title, image)
                normalized_title = ProductFingerprint.normalize_title(title)

                existing = supabase.table("products").select("id").eq("fingerprint", fingerprint).limit(1).execute()
                if existing.data:
                    product_id = existing.data[0]["id"]
                else:
                    created = supabase.table("products").insert(
                        {
                            "title": title,
                            "normalized_title": normalized_title,
                            "primary_image": image,
                            "brand": ProductFingerprint.extract_brand(title),
                            "category": ProductFingerprint.extract_category(title, normalized_platform),
                            "fingerprint": fingerprint,
                        }
                    ).execute()
                    if not created.data:
                        continue
                    product_id = created.data[0]["id"]

                price = AIShoppingService._parse_price(item.get("price"))
                supabase.table("product_stores").upsert(
                    {
                        "product_id": product_id,
                        "platform": normalized_platform,
                        "current_price": price,
                        "currency": "INR",
                        "is_available": True,
                        "url": item.get("profit_link") or item.get("original_link") or "",
                        "last_checked": datetime.utcnow().isoformat(),
                    },
                    on_conflict="product_id,platform",
                ).execute()
            except Exception as e:
                logger.warning("Failed to cache web product result: %s", e)

    @staticmethod
    async def run_chat(supabase: Any, request_payload: Dict[str, Any]) -> Dict[str, Any]:
        query = (request_payload.get("query") or "").strip()
        if not query:
            return {
                "success": True,
                "response": "Please tell me what product you want to find.",
                "products": [],
                "source": "none",
                "applied_filters": {},
                "suggestions": ["Add a product keyword like 'iPhone 15'."],
            }

        cache_key = AIShoppingService._cache_key(request_payload)
        cached_response = AIShoppingService._CHAT_CACHE.get(cache_key)
        if cached_response is not None:
            return deepcopy(cached_response)

        category = AIShoppingService._clean_text(request_payload.get("category")) or AIShoppingService._infer_category(query)
        brand = (request_payload.get("brand") or "").strip() or None
        min_price = AIShoppingService._parse_price(request_payload.get("min_price"))
        max_price = AIShoppingService._parse_price(request_payload.get("max_price"))
        limit = int(request_payload.get("limit") or 8)
        limit = max(1, min(limit, 20))

        if min_price is not None and max_price is not None and min_price > max_price:
            min_price, max_price = max_price, min_price

        filters = ChatFilters(
            query=query,
            category=category,
            brand=brand,
            min_price=min_price,
            max_price=max_price,
            limit=limit,
            strict_filters=bool(request_payload.get("strict_filters", False)),
            allow_web_fallback=bool(request_payload.get("allow_web_fallback", True)),
        )

        # 1) DB search
        db_products = await AIShoppingService._search_database(supabase, filters, source="database")
        source = "database"
        used_relaxed_filters = False

        # 2) Smart relax
        if not db_products:
            relaxed = AIShoppingService._relax_filters(filters)
            if relaxed:
                db_products = await AIShoppingService._search_database(supabase, relaxed, source="database_relaxed")
                if db_products:
                    filters = relaxed
                    source = "database_relaxed"
                    used_relaxed_filters = True

        # 3) Web fallback
        web_products: List[Dict[str, Any]] = []
        if not db_products and filters.allow_web_fallback:
            web_products = await AIShoppingService._search_web(filters)
            if web_products:
                source = "web"
                try:
                    await AIShoppingService._cache_web_results(supabase, web_products)
                except Exception as e:
                    logger.warning("Web cache write failed: %s", e)

        final_products = db_products or web_products
        response_text = await AIShoppingService._build_response_text(
            query=query,
            filters=filters,
            products=final_products,
            source=source,
        )
        suggestions = AIShoppingService._build_suggestions(filters, len(final_products), source)

        response_payload = {
            "success": True,
            "response": response_text,
            "products": final_products,
            "source": source,
            "applied_filters": {
                "query": query,
                "category": filters.category,
                "brand": filters.brand,
                "min_price": filters.min_price,
                "max_price": filters.max_price,
            },
            "used_relaxed_filters": used_relaxed_filters,
            "suggestions": suggestions,
            "next_actions": ["Cheaper", "Top rated", "Same brand", "In stock only"],
            "stats": {
                "db_count": len(db_products),
                "web_count": len(web_products),
                "total_count": len(final_products),
            },
        }
        AIShoppingService._CHAT_CACHE[cache_key] = deepcopy(response_payload)
        return response_payload

    @staticmethod
    def normalize_chat_options(rows: Sequence[Dict[str, Any]]) -> Dict[str, List[str]]:
        categories: set[str] = set()
        brands: set[str] = set()

        for row in rows:
            category = AIShoppingService._clean_text(row.get("category"))
            brand = (row.get("brand") or "").strip()
            if category:
                categories.add(category)
            if brand:
                brands.add(brand)

        default_categories = ["electronics", "fashion", "beauty", "appliances", "home", "sports"]
        categories.update(default_categories)

        return {
            "categories": sorted(categories),
            "brands": sorted(brands),
        }

    @staticmethod
    def get_chat_options(supabase: Any) -> Dict[str, List[str]]:
        cached = AIShoppingService._OPTIONS_CACHE.get("chat_options")
        if cached is not None:
            return deepcopy(cached)

        result = supabase.table("products").select("category,brand").limit(1000).execute()
        normalized = AIShoppingService.normalize_chat_options(result.data or [])
        AIShoppingService._OPTIONS_CACHE["chat_options"] = deepcopy(normalized)
        return normalized

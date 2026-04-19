from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
import asyncio
from typing import List, Optional, Dict, Iterable, Sequence
import logging
import re

from models import ProductData, Platform
from extractors import AmazonExtractor, FlipkartExtractor, MyntraExtractor, AjioExtractor, CromaExtractor, RelianceDigitalExtractor, TataCliqExtractor, NykaaExtractor
from services.affiliate_service import AffiliateService
from services.product_fingerprint import ProductFingerprint

router = APIRouter(prefix="/compare", tags=["compare"])
logger = logging.getLogger(__name__)

# Initialize Search-Capable Extractors
# Note: Ideally we inject these or reuse the ones from main.py
search_extractors = [
    AmazonExtractor(),
    FlipkartExtractor(),
    CromaExtractor(),
    RelianceDigitalExtractor(),
    AjioExtractor(),
    TataCliqExtractor(),
    NykaaExtractor(),
]

class CompareRequest(BaseModel):
    query: str

def _expand_brand_queries(query: str) -> List[str]:
    q_lower = (query or "").lower()
    expansions: List[str] = []

    def add(prefix: str) -> None:
        expanded = f"{prefix} {query}".strip()
        if expanded.lower() != q_lower:
            expansions.append(expanded)

    if any(k in q_lower for k in ["iphone", "ipad", "macbook", "macbookair", "macbookpro"]):
        if "apple" not in q_lower:
            add("apple")
    if "galaxy" in q_lower and "samsung" not in q_lower:
        add("samsung")
    if "pixel" in q_lower and "google" not in q_lower:
        add("google")
    if "redmi" in q_lower and "xiaomi" not in q_lower:
        add("xiaomi")
    if "oneplus" in q_lower and "oneplus" not in q_lower:
        add("oneplus")

    # De-duplicate while preserving order
    seen = set()
    deduped: List[str] = []
    for q in expansions:
        q_key = q.lower()
        if q_key in seen:
            continue
        seen.add(q_key)
        deduped.append(q)
    return deduped


def _simplify_query(query: str) -> str:
    cleaned = query or ""
    # Remove bracketed text
    cleaned = re.sub(r'\\([^\\)]*\\)', ' ', cleaned)
    cleaned = re.sub(r'\\[[^\\]]*\\]', ' ', cleaned)
    # Remove storage/size tokens (e.g., 8GB, 256 GB, 6.5 inch)
    cleaned = re.sub(r'\\b\\d+(?:\\.\\d+)?\\s*(gb|tb|mb)\\b', ' ', cleaned, flags=re.IGNORECASE)
    cleaned = re.sub(r'\\b\\d+(?:\\.\\d+)?\\s*(inch|in|cm|mm)\\b', ' ', cleaned, flags=re.IGNORECASE)
    # Remove common color/finish words
    cleaned = re.sub(
        r'\\b(black|white|red|blue|green|silver|gold|grey|gray|pink|purple|yellow|beige|brown|orange|maroon|navy|teal)\\b',
        ' ',
        cleaned,
        flags=re.IGNORECASE
    )
    # Remove common variant labels
    cleaned = re.sub(r'\\b(ram|rom|storage|with|without|edition|variant)\\b', ' ', cleaned, flags=re.IGNORECASE)
    cleaned = re.sub(r'\\s+', ' ', cleaned).strip()
    return cleaned


def _token_overlap(query_norm: str, title_norm: str) -> float:
    q_tokens = [t for t in query_norm.split() if t]
    if not q_tokens:
        return 0.0
    t_tokens = set(title_norm.split())
    overlap = len([t for t in q_tokens if t in t_tokens])
    return overlap / max(len(q_tokens), 1)

def _compact(text: str) -> str:
    return re.sub(r'\s+', '', text or "")


def _extract_required_tokens(query_norm: str) -> List[str]:
    tokens = [t for t in (query_norm or "").split() if t]
    if not tokens:
        return []

    brand = tokens[0]
    hard_tokens: List[str] = []
    digit_only: List[str] = []

    for t in tokens:
        has_digit = any(ch.isdigit() for ch in t)
        has_alpha = any(ch.isalpha() for ch in t)
        if has_digit and has_alpha and len(t) >= 3:
            hard_tokens.append(t)
        elif has_digit and not has_alpha and len(t) >= 2:
            digit_only.append(t)

    # Prefer model-like token (letters+digits, letters first) within first 4 tokens
    model_token = None
    for idx, t in enumerate(tokens[:4]):
        if t in hard_tokens and re.search(r'[a-z]+\\d', t):
            model_token = t
            break
    if not model_token:
        for idx, t in enumerate(tokens[:4]):
            if t in hard_tokens:
                model_token = t
                break

    required: List[str] = []
    if brand:
        required.append(brand)

    if model_token:
        if model_token not in required:
            required.append(model_token)
    elif digit_only:
        required.append(digit_only[0])
    elif len(tokens) >= 2:
        # For non-digit queries (e.g., "iphone air"), require first two tokens
        required.append(tokens[1])

    # De-duplicate while keeping order
    seen = set()
    deduped: List[str] = []
    for t in required:
        if t in seen:
            continue
        seen.add(t)
        deduped.append(t)
    return deduped


def _token_present(token: str, title_norm: str) -> bool:
    if not token:
        return True
    if token in title_norm:
        return True
    if any(ch.isdigit() for ch in token):
        return token in _compact(title_norm)
    return False


def _passes_required_tokens(required_tokens: Sequence[str], title_norm: str) -> bool:
    if not required_tokens:
        return True
    for t in required_tokens:
        if not _token_present(t, title_norm):
            return False
    return True


def _digit_tokens(text: str) -> set[str]:
    return {t for t in text.split() if any(ch.isdigit() for ch in t)}


def _passes_digit_check(query_norm: str, title_norm: str) -> bool:
    digits = _digit_tokens(query_norm)
    if not digits:
        return True
    title_tokens = set(title_norm.split())
    return len(digits & title_tokens) > 0


def _score_match(query_norms: Sequence[str], title: str) -> float:
    title_norm = ProductFingerprint.normalize_title(title)
    if not title_norm:
        return 0.0
    similarities = [ProductFingerprint.calculate_similarity(q, title) for q in query_norms if q]
    overlaps = [_token_overlap(q, title_norm) for q in query_norms if q]
    similarity = max(similarities) if similarities else 0.0
    overlap = max(overlaps) if overlaps else 0.0
    # Weighted score: similarity primary, token overlap secondary
    return 0.7 * similarity + 0.3 * overlap


def _filter_and_score(
    products: Iterable[ProductData],
    query_norms: Sequence[str],
    digit_check_norm: str,
    min_score: float
) -> List[tuple[float, ProductData]]:
    scored: List[tuple[float, ProductData]] = []
    for p in products:
        if not p.title:
            continue
        title_norm = ProductFingerprint.normalize_title(p.title)
        if not _passes_digit_check(digit_check_norm, title_norm):
            continue
        required_tokens = _extract_required_tokens(digit_check_norm)
        if not _passes_required_tokens(required_tokens, title_norm):
            continue
        score = _score_match(query_norms, p.title)
        overlaps = [_token_overlap(q, title_norm) for q in query_norms if q]
        max_overlap = max(overlaps) if overlaps else 0.0
        token_lens = [len(q.split()) for q in query_norms if q]
        if max_overlap >= 1.0 and any(l <= 2 for l in token_lens):
            score = max(score, 0.8)
        if score >= min_score:
            scored.append((score, p))
    return scored


def _build_core_query(query_norm: str) -> str:
    tokens = [t for t in query_norm.split() if t]
    if not tokens:
        return ""
    brand = tokens[0]
    model = ""
    for t in tokens[1:]:
        if any(ch.isdigit() for ch in t):
            model = t
            break
    if not model and len(tokens) >= 2:
        model = tokens[1]
    core = " ".join([t for t in [brand, model] if t]).strip()
    return core


def _build_query_variants(query: str, simplified_query: str, core_query: str) -> List[str]:
    variants: List[str] = []
    seen: set[str] = set()

    def add(q: str) -> None:
        q = (q or "").strip()
        if not q:
            return
        key = q.lower()
        if key in seen:
            return
        seen.add(key)
        variants.append(q)

    long_query = len(query) > 60 or len(query.split()) > 8

    expanded = _expand_brand_queries(query)
    expanded_simplified = _expand_brand_queries(simplified_query) if simplified_query else []
    expanded_core = _expand_brand_queries(core_query) if core_query else []

    if long_query:
        add(core_query)
        add(simplified_query)
        for q in expanded_simplified:
            add(q)
        for q in expanded_core:
            add(q)
        for q in expanded:
            add(q)
        add(query)
    else:
        add(query)
        add(simplified_query)
        add(core_query)
        for q in expanded:
            add(q)
        for q in expanded_simplified:
            add(q)
        for q in expanded_core:
            add(q)

    return variants[:2]  # Limit to max 2 queries to avoid massive thread pool lockups

@router.post("/", response_model=List[ProductData])
async def compare_products(request: CompareRequest):
    """
    Search key stores for a product query and return sorted results.
    """
    query = request.query.strip()
    if not query:
        raise HTTPException(status_code=400, detail="Query cannot be empty")
        
    logger.info(f"Comparing prices for: {query}")
    
    # Run searches in parallel (with timeout)
    async def run_search(extractor, queries: List[str], timeout_s: float = 7.0):
        results: List[ProductData] = []
        seen_urls: set[str] = set()
        for q in queries:
            try:
                res = await asyncio.wait_for(asyncio.to_thread(extractor.search, q), timeout=timeout_s)
            except Exception as e:
                logger.error(f"Search failed for {extractor.__class__.__name__} query='{q}': {e}")
                res = []
            for p in res or []:
                url_key = (p.url or "").strip().lower()
                if not url_key or url_key in seen_urls:
                    continue
                seen_urls.add(url_key)
                results.append(p)
            if len(results) >= 6:
                break
        return results

    simplified_query = _simplify_query(query)
    query_norm = ProductFingerprint.normalize_title(query)
    simplified_norm = ProductFingerprint.normalize_title(simplified_query) if simplified_query else ""
    core_norm = ProductFingerprint.normalize_title(_build_core_query(query_norm))
    query_norms = [q for q in [query_norm, simplified_norm, core_norm] if q]

    query_variants = _build_query_variants(query, simplified_query, core_norm)

    # Launch initial tasks
    tasks = [run_search(ext, query_variants) for ext in search_extractors]
    results_lists = await asyncio.gather(*tasks)

    # Flatten results
    all_products: List[ProductData] = []
    for r_list in results_lists:
        all_products.extend(r_list)

    # Deduplicate by URL + store
    deduped: Dict[str, ProductData] = {}
    for p in all_products:
        url_key = (p.url or "").strip().lower()
        store_key = getattr(p.store, "value", p.store)
        key = f"{store_key}|{url_key}"
        if key in deduped:
            continue
        deduped[key] = p
    all_products = list(deduped.values())

    # Filter by similarity for accuracy (fallback to a slightly lower threshold if needed)
    scored = _filter_and_score(all_products, query_norms, query_norm, min_score=0.35)
    if not scored and simplified_norm and simplified_norm != query_norm:
        scored = _filter_and_score(all_products, [simplified_norm, core_norm], query_norm, min_score=0.30)
    if not scored and core_norm and core_norm != simplified_norm:
        scored = _filter_and_score(all_products, [core_norm], core_norm, min_score=0.25)

    # Keep top matches per store to reduce noise
    per_store: dict[str, List[tuple[float, ProductData]]] = {}
    for sim, p in scored:
        store_key = getattr(p.store, "value", p.store)
        per_store.setdefault(store_key, []).append((sim, p))

    filtered: List[ProductData] = []
    for _, items in per_store.items():
        items.sort(key=lambda x: x[0], reverse=True)
        filtered.extend([p for _, p in items[:1]])

    # Sort by similarity then price
    # Sort by score then price
    filtered.sort(key=lambda p: (
        -_score_match(query_norms, p.title),
        p.price or 1e12
    ))

    # Inject Affiliate Links and Enrich details if missing
    async def enrich(p: ProductData) -> ProductData:
        # Generate affiliate link
        p.url = await AffiliateService.generate_profit_link(p.url)
        
        # If price/image missing (discovery search results), try quick enrichment
        if p.price is None or not p.image:
            try:
                # Identify corresponding extractor
                ext_name = p.store.value.lower().replace("_", "")
                ext = next((e for e in search_extractors if e.__class__.__name__.lower().startswith(ext_name)), None)
                if ext:
                    # Fetch real details - use to_thread because extract is sync
                    # Add timeout to enrichment to prevent hanging
                    res = await asyncio.wait_for(asyncio.to_thread(ext.extract, p.url), timeout=5.0)
                    if res:
                        p.price = res.price if res.price else p.price
                        p.image = res.image if res.image else p.image
                        p.title = res.title if res.title else p.title
            except Exception as e:
                logger.debug(f"Enrichment skipped for {p.url}: {e}")
        return p

    # Process enrichment in parallel for the final filtered set (limit to 10 entries for speed)
    enriched = await asyncio.gather(*[enrich(p) for p in filtered[:10]])

    logger.info(f"Found {len(enriched)} results for '{query}'")
    return enriched

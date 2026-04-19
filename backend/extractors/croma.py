"""Croma product data extractor."""
import json
import logging
import os
import re
from typing import Optional, List, Any
from bs4 import BeautifulSoup
from models import ProductData, Platform
from extractors.base import BaseExtractor

logger = logging.getLogger(__name__)


class CromaExtractor(BaseExtractor):
    """Extractor for Croma product pages."""

    def extract(self, url: str) -> ProductData:
        soup = self._fetch_with_impersonation(url)
        if not soup:
            raise Exception("Failed to fetch Croma page")

        candidates: list[ProductData] = []
        for method in (
            self._extract_from_jsonld,
            self._extract_from_initial_data,
            self._extract_from_meta,
            self._extract_from_scripts,
        ):
            try:
                data = method(soup, url)
            except Exception:
                data = None
            if data:
                candidates.append(data)

        merged = self._merge_candidates(candidates, url)
        if merged:
            self._debug_dump_if_incomplete(soup, merged, "merged")
            return merged

        raise Exception("Could not extract Croma product data")

    def _fetch_with_impersonation(self, url: str) -> Optional[BeautifulSoup]:
        try:
            from curl_cffi import requests as crequests
            headers = {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
                'Accept-Language': 'en-IN,en;q=0.9,en-US;q=0.8',
                'Referer': 'https://www.google.com/',
                'Upgrade-Insecure-Requests': '1',
            }
            resp = crequests.get(url, headers=headers, impersonate="chrome110", timeout=8)
            if resp.status_code == 200:
                if os.getenv("DEBUG_EXTRACT_HTML") == "1":
                    snippet = resp.text[:2000]
                    logger.info(f"Croma HTML snippet: {snippet}")
                return BeautifulSoup(resp.content, 'lxml')
        except Exception as e:
            logger.warning(f"Croma impersonation fetch failed: {e}")
        return self.fetch_page(url)

    def _debug_dump_if_incomplete(self, soup: BeautifulSoup, data: ProductData, source: str) -> None:
        if os.getenv("DEBUG_EXTRACT_HTML") != "1":
            return
        if data.price is not None and data.image:
            return
        try:
            html = str(soup)
            snippet = html[:3000]
            logger.info(f"Croma incomplete extraction via {source}. HTML snippet: {snippet}")
            with open("debug_croma.html", "w", encoding="utf-8") as f:
                f.write(html)
        except Exception:
            pass

    def _merge_candidates(self, candidates: List[ProductData], url: str) -> Optional[ProductData]:
        title = ""
        image = ""
        price = None
        for data in candidates:
            if not data:
                continue
            if (not title or title == "Croma Product") and data.title and data.title != "Croma Product":
                title = self._normalize_title(data.title)
            if not image and data.image:
                image = data.image
            if price is None and data.price is not None:
                price = data.price

        if title or image or price is not None:
            return ProductData(
                title=title or "Croma Product",
                price=price,
                image=image or "",
                store=Platform.CROMA,
                url=url,
                currency='INR'
            )
        return None

    def _extract_from_initial_data(self, soup: BeautifulSoup, url: str) -> Optional[ProductData]:
        for script in soup.find_all('script'):
            content = script.string or script.get_text()
            if not content or 'window.__INITIAL_DATA__' not in content:
                continue
            data = self._parse_window_json(content, 'window.__INITIAL_DATA__')
            if not isinstance(data, dict):
                continue

            pdp = data.get('pdpReducer', {}).get('pdpData', {})
            price_state = data.get('pdpPriceReducer', {}).get('pdpPriceData', {})

            title = ""
            if isinstance(pdp, dict):
                title = self._normalize_title(pdp.get('productName') or pdp.get('name') or pdp.get('title') or "")

            price_val = None
            if isinstance(price_state, dict):
                for key in ['sellingPrice', 'offerPrice', 'price', 'finalPrice', 'mrp', 'msp']:
                    price_val = self._coerce_price(price_state.get(key))
                    if price_val is not None:
                        break

            if price_val is None and isinstance(pdp, dict):
                for key in ['sellingPrice', 'offerPrice', 'price', 'finalPrice', 'mrp', 'msp']:
                    price_val = self._coerce_price(pdp.get(key))
                    if price_val is not None:
                        break

            image = ""
            if isinstance(pdp, dict):
                image = self._extract_first_image(
                    pdp.get('images') or pdp.get('imageGallery') or pdp.get('image')
                )

            if title or image or price_val is not None:
                return ProductData(
                    title=title or "Croma Product",
                    price=price_val,
                    image=image or "",
                    store=Platform.CROMA,
                    url=url,
                    currency='INR'
                )
        return None

    def _parse_window_json(self, script: str, marker: str) -> Optional[dict]:
        idx = script.find(marker)
        if idx == -1:
            return None
        start = script.find('{', idx)
        if start == -1:
            return None
        json_str = self._extract_balanced_json(script, start)
        if not json_str:
            return None
        json_str = self._sanitize_js_json(json_str)
        try:
            return json.loads(json_str)
        except Exception:
            return None

    def _extract_balanced_json(self, text: str, start: int) -> Optional[str]:
        depth = 0
        in_str = False
        escape = False
        for i in range(start, len(text)):
            ch = text[i]
            if in_str:
                if escape:
                    escape = False
                elif ch == '\\':
                    escape = True
                elif ch == '"':
                    in_str = False
                continue
            else:
                if ch == '"':
                    in_str = True
                elif ch == '{':
                    depth += 1
                elif ch == '}':
                    depth -= 1
                    if depth == 0:
                        return text[start:i + 1]
        return None

    def _sanitize_js_json(self, raw: str) -> str:
        sanitized = re.sub(r'\\bundefined\\b', 'null', raw)
        sanitized = re.sub(r'\\bNaN\\b', 'null', sanitized)
        sanitized = re.sub(r'\\bInfinity\\b', 'null', sanitized)
        return sanitized

    def _coerce_price(self, val: Any) -> Optional[float]:
        if val is None:
            return None
        if isinstance(val, (int, float)):
            return float(val)
        if isinstance(val, dict):
            for key in ['value', 'amount', 'price', 'mrp', 'sellingPrice']:
                if key in val:
                    return self._coerce_price(val.get(key))
            return None
        if isinstance(val, str):
            parsed = self.parse_price(val)
            if parsed is not None:
                return parsed
            try:
                return float(val)
            except Exception:
                return None
        return None

    def _extract_first_image(self, val: Any) -> str:
        if not val:
            return ""
        if isinstance(val, str):
            return val
        if isinstance(val, dict):
            for key in ['url', 'src', 'link', 'imageUrl', 'imageURL']:
                if val.get(key):
                    return val.get(key)
        if isinstance(val, list) and val:
            return self._extract_first_image(val[0])
        return ""

    def _extract_from_jsonld(self, soup: BeautifulSoup, url: str) -> Optional[ProductData]:
        json_ld_tags = soup.find_all('script', type='application/ld+json')
        for tag in json_ld_tags:
            try:
                data = json.loads(tag.string)
                if isinstance(data, list):
                    for item in data:
                        if isinstance(item, dict) and item.get('@type') == 'Product':
                            data = item
                            break
                if isinstance(data, dict) and data.get('@type') == 'Product':
                    name = self._normalize_title(data.get('name', ''))
                    image = data.get('image', '')
                    if isinstance(image, list) and image:
                        image = image[0]
                    offers = data.get('offers', {})
                    price = None
                    if isinstance(offers, dict):
                        price = offers.get('price')
                    return ProductData(
                        title=name,
                        price=float(price) if price else None,
                        image=image or "",
                        store=Platform.CROMA,
                        url=url,
                        currency='INR'
                    )
            except Exception:
                continue
        return None

    def _extract_from_meta(self, soup: BeautifulSoup, url: str) -> Optional[ProductData]:
        og_title = soup.find('meta', {'property': 'og:title'})
        og_image = soup.find('meta', {'property': 'og:image'}) or soup.find('meta', {'property': 'og:image:secure_url'})
        price_meta = soup.find('meta', {'property': 'product:price:amount'}) or soup.find('meta', {'property': 'og:price:amount'})
        itemprop_price = soup.find('meta', {'itemprop': 'price'})

        title = self._normalize_title(og_title.get('content') if og_title else "")
        image = og_image.get('content') if og_image else ""
        price = None
        if price_meta and price_meta.get('content'):
            try:
                price = float(price_meta.get('content').replace(',', ''))
            except Exception:
                price = None
        elif itemprop_price and itemprop_price.get('content'):
            try:
                price = float(itemprop_price.get('content').replace(',', ''))
            except Exception:
                price = None

        if title or image or price is not None:
            return ProductData(
                title=title or "Croma Product",
                price=price,
                image=image or "",
                store=Platform.CROMA,
                url=url,
                currency='INR'
            )
        return None

    def _extract_from_scripts(self, soup: BeautifulSoup, url: str) -> Optional[ProductData]:
        scripts = self._parse_all_scripts(soup)
        title = ""
        image = ""
        price = None
        for script in scripts:
            if not title:
                match = re.search(r'"name"\s*:\s*"([^"]+)"', script)
                if match:
                    title = self._normalize_title(self.clean_text(match.group(1)))
            if not image:
                match = re.search(r'"image"\s*:\s*"([^"]+)"', script)
                if match:
                    image = match.group(1)
            if price is None:
                for key in ['price', 'sellingPrice', 'offerPrice', 'specialPrice', 'mrp', 'finalPrice']:
                    match = re.search(rf'"{re.escape(key)}"\s*:\s*"?(\d+(?:\.\d+)?)"?', script)
                    if match:
                        try:
                            price = float(match.group(1))
                            break
                        except Exception:
                            price = None
            if title and (image or price is not None):
                break

        if title or image or price is not None:
            return ProductData(
                title=title or "Croma Product",
                price=price,
                image=image or "",
                store=Platform.CROMA,
                url=url,
                currency='INR'
            )
        # Regex fallback on full HTML
        try:
            html = str(soup)
            match = re.search(r'"price"\s*:\s*"?(\d+(?:\.\d+)?)"?', html)
            if not match:
                match = re.search(r'(?:₹|Rs\.?)\s*(\d+(?:,\d+)?)', html)
            if match:
                price = float(match.group(1).replace(',', ''))
                return ProductData(
                    title=title or "Croma Product",
                    price=price,
                    image=image or "",
                    store=Platform.CROMA,
                    url=url,
                    currency='INR'
                )
        except Exception:
            pass
        return None

    def _normalize_title(self, title: str) -> str:
        if not title:
            return ""
        clean = self.clean_text(title)
        clean = re.sub(r'^\s*(?:Buy|Shop)\s+', '', clean, flags=re.IGNORECASE)
        clean = re.sub(r'\s+Online\s*-\s*Croma\s*$', '', clean, flags=re.IGNORECASE)
        clean = re.sub(r'\s+Online\b.*Croma\s*$', '', clean, flags=re.IGNORECASE)
        clean = re.sub(r'\s*-\s*Croma\s*$', '', clean, flags=re.IGNORECASE)
        clean = re.sub(r'\s*\|\s*Croma\s*$', '', clean, flags=re.IGNORECASE)
        clean = re.sub(r'\s+Online\s*$', '', clean, flags=re.IGNORECASE)
        return clean.strip()

    def normalize_title(self, title: str) -> str:
        return self._normalize_title(title)

    def search(self, query: str) -> list[ProductData]:
        """Search Croma using their internal API endpoint."""
        import urllib.parse
        results: list[ProductData] = []
        
        # Internal API endpoint discovered via network research
        encoded_query = urllib.parse.quote_plus(f"{query}:relevance")
        api_url = f"https://api.croma.com/searchservices/v1/search?currentPage=0&query={encoded_query}&fields=FULL&channel=WEB&spellOpt=DEFAULT"
        
        try:
            data = self.fetch_json(api_url)
            if not data or 'products' not in data:
                return results
                
            for p in data.get('products', []):
                title = p.get('name') or p.get('title') or ""
                code = p.get('code', '')
                
                # Construct URL
                url = f"https://www.croma.com/p/{code}"
                if p.get('url'):
                    url = "https://www.croma.com" + p['url']
                
                # Extract price
                price_val = None
                price_data = p.get('price', {})
                if isinstance(price_data, dict):
                    price_val = price_data.get('value')
                
                # Image
                # Priority: plpImage (used in listings) -> image -> images list
                image = p.get('plpImage') or p.get('image') or ""
                if not image and p.get('images'):
                     for img in p.get('images'):
                        if img.get('format') in ['product', 'superZoom', 'thumbnail']:
                            image = img.get('url')
                            break
                     if not image:
                        image = p.get('images')[0].get('url')
                
                if image and (image.startswith('/') or image.startswith('medias/')):
                    image = "https://www.croma.com" + (image if image.startswith('/') else '/' + image)

                if title and url:
                    results.append(ProductData(
                        title=title,
                        price=float(price_val) if price_val else None,
                        image=image or "",
                        store=Platform.CROMA,
                        url=url,
                        currency='INR'
                    ))
                if len(results) >= 8:
                    break
        except Exception as e:
            logger.warning(f"Croma API search failed: {e}")
            
        return results

    def extract_rich(self, url: str):
        """Extract rich, comprehensive product data. Delegates to the centralized rich extractor."""
        from extractors.rich_extractors import croma_extract_rich
        return croma_extract_rich(self, url)

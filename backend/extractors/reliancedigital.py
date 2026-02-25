"""Reliance Digital product data extractor."""
import json
import logging
import re
from typing import Optional, Any, Dict, List
from bs4 import BeautifulSoup
from models import ProductData, Platform
from extractors.base import BaseExtractor

logger = logging.getLogger(__name__)


class RelianceDigitalExtractor(BaseExtractor):
    """Extractor for Reliance Digital product pages."""

    def extract(self, url: str) -> ProductData:
        soup = self.fetch_page(url)
        if not soup:
            raise Exception("Failed to fetch Reliance Digital page")

        data = self._extract_from_jsonld(soup, url)
        if data:
            return data

        data = self._extract_from_meta(soup, url)
        if data:
            return data

        data = self._extract_from_scripts(soup, url)
        if data:
            return data

        raise Exception("Could not extract Reliance Digital product data")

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
                    name = data.get('name', '')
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
                        store=Platform.RELIANCE_DIGITAL,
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

        title = og_title.get('content') if og_title else ""
        image = og_image.get('content') if og_image else ""
        price = None
        if price_meta and price_meta.get('content'):
            try:
                price = float(price_meta.get('content').replace(',', ''))
            except Exception:
                price = None

        if title or image or price is not None:
            return ProductData(
                title=title or "Reliance Digital Product",
                price=price,
                image=image or "",
                store=Platform.RELIANCE_DIGITAL,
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
                    title = self.clean_text(match.group(1))
            if not image:
                match = re.search(r'"image"\s*:\s*"([^"]+)"', script)
                if match:
                    image = match.group(1)
            if price is None:
                match = re.search(r'"price"\s*:\s*"?(\d+(?:\.\d+)?)"?', script)
                if match:
                    try:
                        price = float(match.group(1))
                    except Exception:
                        price = None
            if title and (image or price is not None):
                break

        if title or image or price is not None:
            return ProductData(
                title=title or "Reliance Digital Product",
                price=price,
                image=image or "",
                store=Platform.RELIANCE_DIGITAL,
                url=url,
                currency='INR'
            )
        return None

    # ========== SEARCH JSON HELPERS ==========

    def _parse_window_json(self, script: str, marker: str) -> Optional[dict]:
        idx = script.find(marker)
        if idx == -1:
            return None
        start_obj = script.find('{', idx)
        start_arr = script.find('[', idx)
        if start_obj == -1 and start_arr == -1:
            return None
        if start_obj != -1 and (start_arr == -1 or start_obj < start_arr):
            start = start_obj
            open_ch, close_ch = '{', '}'
        else:
            start = start_arr
            open_ch, close_ch = '[', ']'
        json_str = self._extract_balanced_json(script, start, open_ch, close_ch)
        if not json_str:
            return None
        json_str = self._sanitize_js_json(json_str)
        try:
            return json.loads(json_str)
        except Exception:
            return None

    def _extract_balanced_json(self, text: str, start: int, open_ch: str, close_ch: str) -> Optional[str]:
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
                elif ch == open_ch:
                    depth += 1
                elif ch == close_ch:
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
        if isinstance(val, str):
            return self.parse_price(val)
        if isinstance(val, dict):
            for key in ['value', 'amount', 'price', 'finalPrice', 'sellingPrice', 'offerPrice', 'discountedPrice', 'mrp']:
                if key in val:
                    parsed = self._coerce_price(val.get(key))
                    if parsed is not None:
                        return parsed
            return None
        if isinstance(val, list):
            for item in val:
                parsed = self._coerce_price(item)
                if parsed is not None:
                    return parsed
        return None

    def _extract_first_image(self, val: Any) -> str:
        if not val:
            return ""
        if isinstance(val, str):
            return val
        if isinstance(val, dict):
            for key in ['url', 'src', 'imageUrl', 'imageURL', 'image', 'link', 'value']:
                if val.get(key):
                    return val.get(key)
            return ""
        if isinstance(val, list):
            for item in val:
                url = self._extract_first_image(item)
                if url:
                    return url
        return ""

    def _extract_image_from_obj(self, obj: Dict[str, Any]) -> str:
        for key in ['image', 'imageUrl', 'imageURL', 'imgUrl', 'productImage', 'images', 'imageUrls', 'thumbnail', 'thumb', 'primaryImage']:
            url = self._extract_first_image(obj.get(key))
            if url:
                return url
        return ""

    def _extract_title_from_obj(self, obj: Dict[str, Any]) -> str:
        for key in ['title', 'name', 'productTitle', 'productName', 'product_name']:
            val = obj.get(key)
            if isinstance(val, str) and val.strip():
                return self.clean_text(val)
        return ""

    def _extract_url_from_obj(self, obj: Dict[str, Any]) -> str:
        for key in ['productUrl', 'relativeProductUrl', 'url', 'canonicalUrl', 'productLink', 'product_url', 'pdpUrl', 'seoUrl', 'seo_url']:
            val = obj.get(key)
            if isinstance(val, str) and val.strip():
                url = val.strip()
                if url.startswith('//'):
                    url = 'https:' + url
                if url.startswith('/'):
                    url = 'https://www.reliancedigital.in' + url
                if 'reliancedigital.in' in url or '/p/' in url:
                    return url
        return ""

    def _collect_products_from_json(self, data: Any, results: List[ProductData], seen: set[str], limit: int) -> None:
        def walk(obj: Any) -> None:
            if len(results) >= limit:
                return
            if isinstance(obj, dict):
                title = self._extract_title_from_obj(obj)
                url = self._extract_url_from_obj(obj)
                if title and url:
                    url_key = url.lower()
                    if url_key not in seen:
                        seen.add(url_key)
                        image = self._extract_image_from_obj(obj)
                        price = None
                        for key in ['price', 'pricing', 'priceInfo', 'finalPrice', 'sellingPrice', 'offerPrice', 'discountedPrice', 'mrp']:
                            if key in obj:
                                price = self._coerce_price(obj.get(key))
                                if price is not None:
                                    break
                        results.append(ProductData(
                            title=title,
                            price=price,
                            image=image or "",
                            store=Platform.RELIANCE_DIGITAL,
                            url=url,
                            currency='INR'
                        ))
                for v in obj.values():
                    walk(v)
            elif isinstance(obj, list):
                for item in obj:
                    walk(item)
        walk(data)

    def _search_from_embedded_json(self, soup: BeautifulSoup) -> list[ProductData]:
        sources: List[Any] = []
        next_tag = soup.find('script', {'id': '__NEXT_DATA__'})
        if next_tag and next_tag.string:
            try:
                sources.append(json.loads(next_tag.string))
            except Exception:
                pass

        for script in soup.find_all('script'):
            content = script.string or script.get_text()
            if not content:
                continue
            for marker in ['window.__INITIAL_STATE__', 'window.__PRELOADED_STATE__']:
                if marker in content:
                    data = self._parse_window_json(content, marker)
                    if isinstance(data, dict):
                        sources.append(data)

        results: List[ProductData] = []
        seen: set[str] = set()
        for data in sources:
            self._collect_products_from_json(data, results, seen, limit=8)
            if len(results) >= 8:
                break
        return results

    def search(self, query: str) -> list[ProductData]:
        import urllib.parse
        encoded = urllib.parse.quote_plus(query)
        search_url = f"https://www.reliancedigital.in/search?q={encoded}"
        soup = self.fetch_page(search_url)
        if not soup:
            return []

        results: list[ProductData] = self._search_from_embedded_json(soup)
        if len(results) >= 5:
            return results

        links = soup.find_all('a', href=True)
        seen: set[str] = {p.url.lower() for p in results if p.url}
        for link in links:
            href = link['href']
            if '/p/' not in href:
                continue
            url = href if href.startswith('http') else f"https://www.reliancedigital.in{href}"
            if url in seen:
                continue
            seen.add(url)

            container = link.find_parent()
            title = self.clean_text(link.get_text()) if link.get_text() else ""
            if not title:
                title = self.clean_text(link.get('title') or link.get('aria-label') or "")
            img = link.find('img')
            image = ""
            if img:
                image = img.get('data-src') or img.get('src') or ""
                if not image:
                    srcset = img.get('data-srcset') or img.get('srcset') or ""
                    if srcset:
                        image = srcset.split(',')[-1].split()[0]
            if image.startswith('//'):
                image = 'https:' + image
            elif image.startswith('/'):
                image = 'https://www.reliancedigital.in' + image
            if not title and img:
                title = self.clean_text(img.get('alt') or img.get('title') or "")
            price = None
            if container:
                match = re.search(r'(?:₹|Rs\.?)\s*(\d+(?:,\d+)?)', container.get_text())
                if match:
                    try:
                        price = float(match.group(1).replace(',', ''))
                    except Exception:
                        price = None

            if title and url:
                results.append(ProductData(
                    title=title,
                    price=price,
                    image=image or "",
                    store=Platform.RELIANCE_DIGITAL,
                    url=url,
                    currency='INR'
                ))
            if len(results) >= 8:
                break

        return results

    def extract_rich(self, url: str):
        """Extract rich, comprehensive product data. Delegates to the centralized rich extractor."""
        from extractors.rich_extractors import reliancedigital_extract_rich
        return reliancedigital_extract_rich(self, url)

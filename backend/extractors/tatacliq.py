"""Tata Cliq product data extractor."""
import json
import logging
import os
import re
from typing import Optional, Any, List, Iterable
from bs4 import BeautifulSoup
from models import ProductData, Platform
from extractors.base import BaseExtractor

logger = logging.getLogger(__name__)


class TataCliqExtractor(BaseExtractor):
    """Extractor for Tata Cliq product pages."""

    def extract(self, url: str) -> ProductData:
        api_data = self._extract_from_api(url)
        if api_data and api_data.price is not None and api_data.image:
            return api_data

        soup = self._fetch_with_impersonation(url)
        if not soup:
            if api_data:
                return api_data
            raise Exception("Failed to fetch Tata Cliq page")

        candidates: list[ProductData] = []
        if api_data:
            candidates.append(api_data)

        api_from_html = self._extract_from_api_from_html(soup, url)
        if api_from_html:
            candidates.append(api_from_html)

        for method in (
            self._extract_from_next_data,
            self._extract_from_jsonld,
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

        raise Exception("Could not extract Tata Cliq product data")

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
                    try:
                        with open("debug_tatacliq_fetch.html", "w", encoding="utf-8") as f:
                            f.write(resp.text)
                    except Exception:
                        pass
                # If we were redirected to a generic page, treat as failure
                final_url = str(getattr(resp, "url", ""))
                if "/p-" not in final_url:
                    logger.warning(f"Tata Cliq fetch returned non-PDP URL: {final_url}")
                    return None
                if os.getenv("DEBUG_EXTRACT_HTML") == "1":
                    snippet = resp.text[:2000]
                    logger.info(f"Tata Cliq HTML snippet: {snippet}")
                return BeautifulSoup(resp.content, 'lxml')
        except Exception as e:
            logger.warning(f"Tata Cliq impersonation fetch failed: {e}")
        return self.fetch_page(url)

    def _extract_from_api(self, url: str) -> Optional[ProductData]:
        product_id = self._extract_product_id(url)
        if not product_id:
            return None

        payload = self._fetch_product_api(product_id, url)
        if not payload:
            return None

        return self._extract_from_api_payload(payload, url)

    def _extract_product_id(self, url: str) -> Optional[str]:
        match = re.search(r'(mp\d{6,})', url, re.IGNORECASE)
        if match:
            return match.group(1).lower()
        match = re.search(r'/p-([a-zA-Z0-9]+)', url)
        if match:
            return match.group(1)
        return None

    def _extract_product_id_from_html(self, soup: BeautifulSoup) -> Optional[str]:
        try:
            html = str(soup)
            match = re.search(r'(mp\d{6,})', html, re.IGNORECASE)
            if match:
                return match.group(1).lower()
            match = re.search(r'\"productId\"\\s*:\\s*\"(mp\d{6,})\"', html, re.IGNORECASE)
            if match:
                return match.group(1).lower()
        except Exception:
            return None
        return None

    def _extract_from_api_from_html(self, soup: BeautifulSoup, url: str) -> Optional[ProductData]:
        product_id = self._extract_product_id_from_html(soup)
        if not product_id:
            return None
        payload = self._fetch_product_api(product_id, url)
        if not payload:
            return None
        return self._extract_from_api_payload(payload, url)

    def _fetch_product_api(self, product_id: str, referer_url: str) -> Optional[dict]:
        api_urls = [
            (
                "https://www.tatacliq.com/marketplacewebservices/v2/mpl/products/"
                f"productDetails/{product_id}?isPwa=true&isMDE=true&isDynamicVar=true"
            ),
            (
                "https://www.tatacliq.com/marketplacewebservices/v2/mpl/products/"
                f"productDetails/{product_id}?isPwa=true"
            ),
            (
                "https://www.tatacliq.com/marketplacewebservices/v2/mpl/products/"
                f"productDetails/{product_id}"
            ),
        ]
        headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Accept': 'application/json, text/plain, */*',
            'Referer': referer_url,
            'Origin': 'https://www.tatacliq.com',
            'Accept-Language': 'en-IN,en;q=0.9,en-US;q=0.8',
            'X-Requested-With': 'XMLHttpRequest',
        }

        for api_url in api_urls:
            try:
                from curl_cffi import requests as crequests
                resp = crequests.get(api_url, headers=headers, impersonate="chrome110", timeout=8)
                if resp.status_code == 200 and resp.text:
                    try:
                        payload = resp.json()
                    except Exception:
                        payload = json.loads(resp.text)
                    if os.getenv("DEBUG_EXTRACT_HTML") == "1":
                        try:
                            with open("debug_tatacliq_api.json", "w", encoding="utf-8") as f:
                                json.dump(payload, f, ensure_ascii=False)
                        except Exception:
                            pass
                    return payload
            except Exception as e:
                logger.warning(f"Tata Cliq API fetch via curl_cffi failed: {e}")

        for api_url in api_urls:
            try:
                resp = self.session.get(api_url, headers=headers, timeout=(3, 8))
                if resp.status_code == 200 and resp.text:
                    payload = resp.json()
                    if os.getenv("DEBUG_EXTRACT_HTML") == "1":
                        try:
                            with open("debug_tatacliq_api.json", "w", encoding="utf-8") as f:
                                json.dump(payload, f, ensure_ascii=False)
                        except Exception:
                            pass
                    return payload
            except Exception as e:
                logger.warning(f"Tata Cliq API fetch via requests failed: {e}")
        return None

    def _extract_from_api_payload(self, payload: dict, url: str) -> Optional[ProductData]:
        product = self._find_product_container(payload)
        data = product if isinstance(product, dict) else payload

        # Prefer payload for price/images if it contains richer fields
        payload_has_rich_price = isinstance(payload, dict) and any(k in payload for k in ['winningSellerPrice', 'mrpPrice'])
        payload_has_rich_images = isinstance(payload, dict) and 'galleryImagesList' in payload
        price_source = payload if payload_has_rich_price else data
        image_source = payload if payload_has_rich_images else data

        title = ""
        image = ""
        price_val = None

        if isinstance(data, dict):
            title = (
                data.get('productName') or data.get('name') or data.get('title') or
                data.get('productTitle') or data.get('displayName') or ""
            )
            price_val = self._extract_price_from_container(price_source)
            if price_val is None and isinstance(data.get('winningSellerPrice'), dict):
                price_val = self._coerce_price(data.get('winningSellerPrice'))
            if price_val is None and isinstance(data.get('mrpPrice'), dict):
                price_val = self._coerce_price(data.get('mrpPrice'))

            image = self._normalize_image(
                image_source.get('imageGallery') or image_source.get('images') or image_source.get('image') or
                image_source.get('imageUrl') or image_source.get('imageURL') or image_source.get('imgUrl')
            ) or ""
            if not image:
                gallery_images = self._extract_gallery_images(image_source)
                if gallery_images:
                    image = self._normalize_image(self._choose_best_url(gallery_images)) or ""

        if not title or price_val is None or not image:
            deep = self._deep_product_search(payload)
            if deep:
                title = title or deep.get('title') or deep.get('name') or ""
                if price_val is None:
                    price_val = deep.get('price')
                if not image:
                    image = deep.get('image') or ""

        if price_val is None:
            price_val = self._scan_for_best_price(payload)

        # Upgrade image if a better one is present elsewhere in the payload
        best_image = self._scan_for_best_image(payload)
        if best_image and self._image_quality_score(best_image) > self._image_quality_score(image):
            image = best_image

        if title or image or price_val is not None:
            return ProductData(
                title=title or "Tata Cliq Product",
                price=price_val,
                image=image or "",
                store=Platform.TATA_CLIQ,
                url=url,
                currency='INR'
            )
        return None

    def _find_product_container(self, data: Any) -> Optional[dict]:
        best = None
        best_score = 0

        def score(obj: dict) -> int:
            s = 0
            if any(k in obj for k in ['productName', 'name', 'title', 'productTitle', 'displayName']):
                s += 2
            if any(k in obj for k in ['sellingPrice', 'offerPrice', 'finalPrice', 'price', 'mrp', 'msp', 'discountedPrice', 'salePrice', 'listingPrice']):
                s += 2
            if isinstance(obj.get('price'), dict) or isinstance(obj.get('prices'), list) or isinstance(obj.get('priceInfo'), dict):
                s += 2
            if any(k in obj for k in ['winningSellerPrice', 'mrpPrice', 'seStartingPrice']):
                s += 3
            if 'galleryImagesList' in obj:
                s += 3
            if any(k in obj for k in ['images', 'image', 'imageGallery', 'imageUrl', 'imageURL', 'imgUrl']):
                s += 1
            return s

        def walk(obj: Any) -> None:
            nonlocal best, best_score
            if isinstance(obj, dict):
                s = score(obj)
                if s > best_score:
                    best_score = s
                    best = obj
                for v in obj.values():
                    walk(v)
            elif isinstance(obj, list):
                for item in obj:
                    walk(item)

        walk(data)
        return best if best_score >= 2 else None

    def _extract_from_next_data(self, soup: BeautifulSoup, url: str) -> Optional[ProductData]:
        try:
            next_data = soup.find('script', {'id': '__NEXT_DATA__'})
            if not next_data or not next_data.string:
                return None
            data = json.loads(next_data.string)
            page_props = data.get('props', {}).get('pageProps', {}) or data.get('pageProps', {})
            product = (
                page_props.get('pdpData') or
                page_props.get('product') or
                page_props.get('productDetails')
            )
            if not isinstance(product, dict):
                # Deep search as fallback
                product = self._deep_product_search(data) or {}

            title = product.get('productName') or product.get('name') or product.get('title') or ""
            price_val = self._extract_price_from_container(product)
            image = ""
            images = product.get('imageGallery') or product.get('images') or []
            image = self._normalize_image(images) or ""

            if title or image or price_val:
                return ProductData(
                    title=title or "Tata Cliq Product",
                    price=price_val,
                    image=image or "",
                    store=Platform.TATA_CLIQ,
                    url=url,
                    currency='INR'
                )
        except Exception:
            return None
        return None

    def _deep_product_search(self, data: dict) -> Optional[dict]:
        """Search nested JSON for likely product fields."""
        try:
            def find_val(data_in, keys):
                if isinstance(data_in, dict):
                    for k, v in data_in.items():
                        if k in keys and v:
                            return v
                        res = find_val(v, keys)
                        if res:
                            return res
                elif isinstance(data_in, list):
                    for item in data_in:
                        res = find_val(item, keys)
                        if res:
                            return res
                return None

            title = find_val(data, {'productName', 'name', 'title', 'productTitle', 'displayName'})
            price_val = find_val(data, {'sellingPrice', 'price', 'mrp', 'offerPrice', 'finalPrice', 'msp', 'discountedPrice', 'salePrice', 'listingPrice'})
            image = find_val(data, {'image', 'imageUrl', 'imageURL', 'imgUrl', 'imgURL', 'imageGallery', 'images'})
            images = find_val(data, {'images', 'imageGallery'})
            image_url = self._normalize_image(images) if images else self._normalize_image(image)
            return {
                'title': title,
                'price': self._coerce_price(price_val),
                'image': image_url or ""
            }
        except Exception:
            return None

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
                        price=self._coerce_price(price),
                        image=self._normalize_image(image) or "",
                        store=Platform.TATA_CLIQ,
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
        image = self._normalize_image(og_image.get('content') if og_image else "") or ""
        price = None
        if price_meta and price_meta.get('content'):
            try:
                price = self.parse_price(price_meta.get('content'))
            except Exception:
                price = None

        if title or image or price is not None:
            return ProductData(
                title=title or "Tata Cliq Product",
                price=price,
                image=image or "",
                store=Platform.TATA_CLIQ,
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
            if not title:
                match = re.search(r'"productName"\s*:\s*"([^"]+)"', script)
                if match:
                    title = self.clean_text(match.group(1))
            if not image:
                match = re.search(r'"image"\s*:\s*"([^"]+)"', script)
                if match:
                    image = self._normalize_image(match.group(1)) or ""
            if price is None:
                match = re.search(r'"price"\s*:\s*"?(\d+(?:\.\d+)?)"?', script)
                if match:
                    try:
                        price = self.parse_price(match.group(1))
                    except Exception:
                        price = None
            if title and (image or price is not None):
                break

        if title or image or price is not None:
            return ProductData(
                title=title or "Tata Cliq Product",
                price=price,
                image=image or "",
                store=Platform.TATA_CLIQ,
                url=url,
                currency='INR'
            )

        # HTML regex fallback
        try:
            html = str(soup)
            title_match = re.search(r'"productName"\s*:\s*"([^"]+)"', html)
            price_match = re.search(r'"(?:sellingPrice|offerPrice|finalPrice|price|mrp)"\s*:\s*"?(\d+(?:\.\d+)?)"?', html)
            image_match = re.search(r'"imageUrl"\s*:\s*"([^"]+)"', html)

            title = self.clean_text(title_match.group(1)) if title_match else ""
            image = self._normalize_image(image_match.group(1) if image_match else "") or ""
            price = self.parse_price(price_match.group(1)) if price_match else None

            if title or image or price is not None:
                return ProductData(
                    title=title or "Tata Cliq Product",
                    price=price,
                    image=image or "",
                    store=Platform.TATA_CLIQ,
                    url=url,
                    currency='INR'
                )
        except Exception:
            pass
        return None

    def _normalize_image(self, image_val) -> Optional[str]:
        try:
            url = self._pick_best_image(image_val)
            if not url:
                return None
            if url.startswith("//"):
                url = "https:" + url
            if url.startswith("/medias/") or url.startswith("/assets/"):
                url = "https://assets.tatacliq.com" + url
            elif url.startswith("/"):
                url = "https://www.tatacliq.com" + url
            if self._is_placeholder_image(url):
                return None
            return self._fix_image_quality(url)
        except Exception:
            return None

    def _pick_best_image(self, image_val) -> str:
        def extract_url(item: Any) -> str:
            if isinstance(item, str):
                return item
            if isinstance(item, dict):
                for key in ['superZoom', 'zoom', 'hiRes', 'highRes', 'largeImage', 'large', 'mainImage', 'image', 'url', 'src', 'link', 'imageUrl', 'imageURL', 'imgUrl', 'value']:
                    if item.get(key):
                        return item.get(key)
                return ""
            return ""

        if isinstance(image_val, str):
            return image_val
        if isinstance(image_val, dict):
            return extract_url(image_val)
        if isinstance(image_val, list) and image_val:
            candidates = [extract_url(item) for item in image_val if extract_url(item)]
            if not candidates:
                return ""
            return self._choose_best_url(candidates)
        return ""

    def _choose_best_url(self, urls: Iterable[str]) -> str:
        def score(u: str) -> int:
            u_lower = u.lower()
            s = 0
            if "img.tatacliq.com" in u_lower:
                s += 4
            if "assets.tatacliq.com" in u_lower or "medias" in u_lower:
                s += 2
            if "zoom" in u_lower or "original" in u_lower:
                s += 3
            if "large" in u_lower or "xl" in u_lower or "hi" in u_lower or "high" in u_lower:
                s += 2
            if any(x in u_lower for x in ["1200", "1080", "1000", "900", "800"]):
                s += 1
            dim_match = re.search(r'(\\d{2,4})wx(\\d{2,4})h', u_lower)
            if dim_match:
                s += int(dim_match.group(1))
            if "thumbnail" in u_lower or "thumb" in u_lower or "small" in u_lower or "low" in u_lower:
                s -= 2
            if "logo" in u_lower or "brand" in u_lower or "icon" in u_lower:
                s -= 3
            return s
        return sorted(urls, key=lambda u: (score(u), len(u)), reverse=True)[0]

    def _fix_image_quality(self, image_url: str) -> str:
        if not image_url:
            return ""
        image_url = re.sub(r'-\d+Wx\d+H-', '-1000Wx1000H-', image_url)
        image_url = re.sub(r'/\d{2,4}x\d{2,4}/', '/1000x1000/', image_url)
        image_url = re.sub(r'/w_\d+,h_\d+/', '/w_1000,h_1000/', image_url)
        image_url = re.sub(r'([?&](?:w|width)=)\d+', r'\g<1>1000', image_url)
        image_url = re.sub(r'([?&](?:h|height)=)\d+', r'\g<1>1000', image_url)
        image_url = re.sub(r'([?&](?:wid|hei)=)\d+', r'\g<1>1000', image_url)
        image_url = re.sub(r'([?&]resize=)\d+(?:[:x]\d+)?', r'\g<1>1000:1000', image_url)
        image_url = re.sub(r'([?&]im=Resize\()\d+(?:[:x,]\d+)?\)', r'\g<1>1000,1000)', image_url)
        return image_url

    def _is_placeholder_image(self, url: str) -> bool:
        u = url.lower()
        return (
            "tatacliq.com/images/icons/" in u or
            "newfavicon" in u or
            "icon-512x512" in u or
            "favicon" in u or
            "logo" in u or
            "brand" in u
        )

    def _image_quality_score(self, url: str) -> int:
        if not url:
            return 0
        score = 0
        lower = url.lower()
        if "assets.tatacliq.com" in lower or "medias" in lower:
            score += 2
        match = re.search(r'(?:wid|width|w)=([0-9]{2,4})', lower)
        if match:
            score += int(match.group(1))
        match = re.search(r'-(\d{2,4})wx(\d{2,4})h-', lower)
        if match:
            score += int(match.group(1))
        return score

    def normalize_image(self, image: str) -> str:
        return self._normalize_image(image) or ""

    def _extract_price_from_container(self, data: Any) -> Optional[float]:
        if not isinstance(data, dict):
            return self._coerce_price(data)

        # Prefer explicit winning seller price if present
        winning = data.get('winningSellerPrice')
        win_val = self._coerce_price(winning)
        if win_val is not None:
            return win_val

        mrp_val = None
        for key in ['mrp', 'msp', 'regularPrice', 'listPrice', 'maxPrice']:
            mrp_val = self._coerce_price(data.get(key))
            if mrp_val is not None:
                break

        for key in ['sellingPrice', 'offerPrice', 'finalPrice', 'price', 'mrp', 'msp', 'discountedPrice', 'salePrice', 'listingPrice', 'winningSellerPrice']:
            val = self._coerce_price(data.get(key))
            if val is not None:
                if mrp_val and mrp_val > 500 and val < (0.3 * mrp_val):
                    # Ignore unrealistically low prices relative to MRP
                    continue
                return val

        for key in ['priceInfo', 'pricing', 'priceDetails', 'priceData', 'priceObj']:
            if key in data:
                val = self._coerce_price(data.get(key))
                if val is not None:
                    return val

        if isinstance(data.get('price'), dict) or isinstance(data.get('price'), list):
            val = self._coerce_price(data.get('price'))
            if val is not None:
                return val

        prices = data.get('prices') or data.get('priceList') or data.get('priceDetails')
        if isinstance(prices, list):
            for entry in prices:
                if not isinstance(entry, dict):
                    continue
                ptype = str(entry.get('priceType') or entry.get('type') or "").lower()
                if ptype in {"selling", "sale", "offer", "final", "deal"}:
                    val = self._coerce_price(entry.get('price') or entry.get('value') or entry.get('amount'))
                    if val is not None:
                        if mrp_val and mrp_val > 500 and val < (0.3 * mrp_val):
                            continue
                        return val
            for entry in prices:
                val = self._coerce_price(entry)
                if val is not None:
                    return val

        return None

    def _scan_for_best_price(self, payload: Any) -> Optional[float]:
        priority_values: list[float] = []
        fallback_values: list[float] = []

        def consider(key: str, val: Any) -> None:
            if val is None:
                return
            key_l = key.lower()
            if "sestartingprice" in key_l or "starting" in key_l:
                return
            parsed = self._coerce_price(val)
            if parsed is None:
                return
            # plausible bounds
            if parsed <= 0 or parsed > 1_000_000:
                return
            if any(k in key_l for k in ["selling", "offer", "final", "discount", "sale", "deal", "listing", "price"]):
                priority_values.append(parsed)
            elif any(k in key_l for k in ["mrp", "msp", "regular"]):
                fallback_values.append(parsed)

        def walk(obj: Any) -> None:
            if isinstance(obj, dict):
                for k, v in obj.items():
                    key_l = k.lower()
                    if "price" in key_l or key_l in {"mrp", "msp"}:
                        consider(k, v)
                    if isinstance(v, (dict, list)):
                        walk(v)
            elif isinstance(obj, list):
                for item in obj:
                    walk(item)

        walk(payload)
        if priority_values:
            return self._filtered_median(priority_values)
        if fallback_values:
            return self._filtered_median(fallback_values)
        return None

    def _median_value(self, values: list[float]) -> Optional[float]:
        if not values:
            return None
        values = sorted(values)
        mid = len(values) // 2
        if len(values) % 2 == 1:
            return values[mid]
        return (values[mid - 1] + values[mid]) / 2

    def _filtered_median(self, values: list[float]) -> Optional[float]:
        if not values:
            return None
        values = sorted(values)
        max_val = values[-1]
        if max_val >= 500:
            values = [v for v in values if v >= max_val * 0.25]
            if not values:
                return max_val
        return self._median_value(values)

    def _scan_for_best_image(self, payload: Any) -> Optional[str]:
        candidates: list[str] = []

        def add_candidate(val: Any) -> None:
            url = self._normalize_image(val) if isinstance(val, (str, dict, list)) else None
            if url:
                candidates.append(url)

        def walk(obj: Any) -> None:
            if isinstance(obj, dict):
                for k, v in obj.items():
                    key_l = k.lower()
                    if isinstance(v, (dict, list)):
                        walk(v)
                    else:
                        if "logo" in key_l or "brand" in key_l:
                            continue
                        if any(x in key_l for x in ["image", "img", "media", "thumbnail", "zoom"]):
                            add_candidate(v)
                        elif isinstance(v, str) and self._looks_like_image_url(v):
                            add_candidate(v)
            elif isinstance(obj, list):
                for item in obj:
                    walk(item)

        walk(payload)
        if not candidates:
            return None
        return self._choose_best_url(candidates)

    def _extract_gallery_images(self, data: dict) -> list[str]:
        images: list[str] = []
        try:
            galleries = data.get('galleryImagesList') or []
            if isinstance(galleries, list):
                for gallery in galleries:
                    if not isinstance(gallery, dict):
                        continue
                    items = gallery.get('galleryImages') or []
                    if isinstance(items, list):
                        for item in items:
                            if isinstance(item, dict):
                                val = item.get('value') or item.get('url') or item.get('src')
                                if val:
                                    images.append(val)
                            elif isinstance(item, str):
                                images.append(item)
        except Exception:
            return images
        return images

    def _looks_like_image_url(self, url: str) -> bool:
        if not isinstance(url, str):
            return False
        u = url.lower()
        if "logo" in u or "brand" in u or "icon" in u:
            return False
        return (
            ("tatacliq.com" in u or "tatadigital" in u or "img.tatacliq.com" in u) and
            any(ext in u for ext in [".jpg", ".jpeg", ".png", ".webp"])
        )

    def _coerce_price(self, val: Any) -> Optional[float]:
        if val is None:
            return None
        if isinstance(val, (int, float)):
            return self._normalize_price_scale(float(val))
        if isinstance(val, list):
            for item in val:
                parsed = self._coerce_price(item)
                if parsed is not None:
                    return parsed
            return None
        if isinstance(val, dict):
            for key in ['value', 'amount', 'price', 'mrp', 'sellingPrice', 'offerPrice', 'finalPrice', 'discountedPrice', 'salePrice', 'listingPrice', 'formattedValue', 'displayValue', 'min', 'max', 'minimum', 'maximum']:
                if key in val:
                    return self._coerce_price(val.get(key))
            return None
        if isinstance(val, str):
            parsed = self.parse_price(val)
            if parsed is not None:
                return self._normalize_price_scale(parsed)
            try:
                return self._normalize_price_scale(float(val))
            except Exception:
                return None
        return None

    def _normalize_price_scale(self, value: float) -> float:
        # Heuristic: some TataCliq values appear in paise (e.g., 169900 -> 1699.00)
        if value >= 100000 and value % 100 == 0:
            scaled = value / 100
            if 100 <= scaled <= 200000:
                return scaled
        return value

    def _debug_dump_if_incomplete(self, soup: BeautifulSoup, data: ProductData, source: str) -> None:
        if os.getenv("DEBUG_EXTRACT_HTML") != "1":
            return
        if data.price is not None and data.image:
            return
        try:
            html = str(soup)
            snippet = html[:3000]
            logger.info(f"Tata Cliq incomplete extraction via {source}. HTML snippet: {snippet}")
            with open("debug_tatacliq.html", "w", encoding="utf-8") as f:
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
            if (not title or title == "Tata Cliq Product") and data.title and data.title != "Tata Cliq Product":
                title = data.title
            if data.image:
                if not image or self._image_quality_score(data.image) > self._image_quality_score(image):
                    image = data.image
            if price is None and data.price is not None:
                price = data.price

        if title or image or price is not None:
            return ProductData(
                title=title or "Tata Cliq Product",
                price=price,
                image=image or "",
                store=Platform.TATA_CLIQ,
                url=url,
                currency='INR'
            )
        return None

    def search(self, query: str) -> list[ProductData]:
        """Search Tata Cliq using their internal API endpoint."""
        import urllib.parse
        results: list[ProductData] = []
        
        encoded_query = urllib.parse.quote_plus(query)
        # Tata Cliq Search API discovered via network research
        api_url = f"https://www.tatacliq.com/marketplacewebservices/v2/mpl/products/search?searchText={encoded_query}&isPwa=true&pageSize=10"
        
        try:
            data = self.fetch_json(api_url)
            if not data or 'products' not in data:
                return results
                
            for p in data.get('products', []):
                title = p.get('productName', '')
                code = p.get('productId', '')
                
                # Construct URL
                url = f"https://www.tatacliq.com/p-{code}"
                
                # Extract price
                price_val = None
                p_price = p.get('price', {})
                if isinstance(p_price, dict):
                    price_val = p_price.get('sellingPrice') or p_price.get('value')
                
                # Image
                image = p.get('imageURL') or ""
                if image:
                    image = self._normalize_image(image)

                if title and url:
                    results.append(ProductData(
                        title=title,
                        price=float(price_val) if price_val else None,
                        image=image or "",
                        store=Platform.TATA_CLIQ,
                        url=url,
                        currency='INR'
                    ))
                if len(results) >= 8:
                    break
        except Exception as e:
            logger.warning(f"Tata Cliq API search failed: {e}")
            
        return results

    def extract_rich(self, url: str):
        """Extract rich, comprehensive product data. Delegates to the centralized rich extractor."""
        from extractors.rich_extractors import tatacliq_extract_rich
        return tatacliq_extract_rich(self, url)

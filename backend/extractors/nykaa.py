"""Nykaa product data extractor."""
import json
import logging
import re
from typing import Optional
from bs4 import BeautifulSoup
from models import ProductData, Platform
from extractors.base import BaseExtractor

logger = logging.getLogger(__name__)


class NykaaExtractor(BaseExtractor):
    """Extractor for Nykaa product pages."""

    def extract(self, url: str) -> ProductData:
        soup = self._fetch_with_impersonation(url)
        if not soup:
            raise Exception("Failed to fetch Nykaa page")

        data = self._extract_from_next_data(soup, url)
        if data:
            return data

        data = self._extract_from_jsonld(soup, url)
        if data:
            return data

        data = self._extract_from_meta(soup, url)
        if data:
            return data

        data = self._extract_from_scripts(soup, url)
        if data:
            return data

        raise Exception("Could not extract Nykaa product data")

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
                return BeautifulSoup(resp.content, 'lxml')
        except Exception as e:
            logger.warning(f"Nykaa impersonation fetch failed: {e}")
        return self.fetch_page(url)

    def _extract_from_next_data(self, soup: BeautifulSoup, url: str) -> Optional[ProductData]:
        try:
            next_data = soup.find('script', {'id': '__NEXT_DATA__'})
            if not next_data or not next_data.string:
                return None
            data = json.loads(next_data.string)
            page_props = data.get('props', {}).get('pageProps', {}) or data.get('pageProps', {})
            product = page_props.get('product') or page_props.get('productData') or page_props.get('pdpData') or {}
            if not isinstance(product, dict):
                return None

            title = product.get('name') or product.get('title') or product.get('productName') or ""
            price_val = product.get('price') or product.get('discountedPrice') or product.get('mrp')
            images = product.get('images') or product.get('imageGallery') or []
            image = self._normalize_image(images)

            if title or image or price_val:
                return ProductData(
                    title=title or "Nykaa Product",
                    price=float(price_val) if price_val else None,
                    image=image or "",
                    store=Platform.NYKAA,
                    url=url,
                    currency='INR'
                )
        except Exception:
            return None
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
                        price=float(price) if price else None,
                        image=image or "",
                        store=Platform.NYKAA,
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

        title = og_title.get('content') if og_title else ""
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
                title=title or "Nykaa Product",
                price=price,
                image=image or "",
                store=Platform.NYKAA,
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
                title=title or "Nykaa Product",
                price=price,
                image=image or "",
                store=Platform.NYKAA,
                url=url,
                currency='INR'
            )
        return None

    def _normalize_image(self, image_val) -> Optional[str]:
        try:
            if isinstance(image_val, str):
                return image_val
            if isinstance(image_val, dict):
                return image_val.get('url') or image_val.get('src') or image_val.get('link')
            if isinstance(image_val, list) and image_val:
                first = image_val[0]
                if isinstance(first, str):
                    return first
                if isinstance(first, dict):
                    return first.get('url') or first.get('src') or first.get('link')
        except Exception:
            return None
        return None

    def search(self, query: str) -> list[ProductData]:
        import urllib.parse
        results: list[ProductData] = []
        encoded = urllib.parse.quote_plus(query)
        search_url = f"https://www.nykaa.com/search/result/?q={encoded}"
        soup = self.fetch_page(search_url)
        if not soup:
            return results

        # If query is for electronics, we should ignore accessories in results
        is_electronics = any(x in query.lower() for x in ['iphone', 'galaxy', 'macbook', 'ipad', 's23', 's24', 'laptop', 'tablet'])

        links = soup.find_all('a', href=True)
        seen: set[str] = set()
        for link in links:
            href = link['href']
            if '/p/' not in href and '/buy' not in href:
                continue
            url = href if href.startswith('http') else f"https://www.nykaa.com{href}"
            if url in seen:
                continue
            seen.add(url)

            container = link.find_parent()
            title = self.clean_text(link.get_text()) if link.get_text() else ""
            
            # Noise filter for Nykaa accessories
            if is_electronics:
                title_lower = title.lower()
                if any(x in title_lower for x in ['case', 'cover', 'pouch', 'protector', 'tempered', 'skin', 'stand', 'cable']):
                    continue

            img = link.find('img')
            image = img.get('src') if img else ""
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
                    store=Platform.NYKAA,
                    url=url,
                    currency='INR'
                ))
            if len(results) >= 8:
                break

        return results

    def extract_rich(self, url: str):
        """Extract rich, comprehensive product data. Delegates to the centralized rich extractor."""
        from extractors.rich_extractors import nykaa_extract_rich
        return nykaa_extract_rich(self, url)

"""JioMart product data extractor."""
import json
import logging
import re
from typing import Optional
from bs4 import BeautifulSoup
from models import ProductData, Platform
from extractors.base import BaseExtractor

logger = logging.getLogger(__name__)

class JioMartExtractor(BaseExtractor):
    """
    Extractor for JioMart product pages.
    Requires robust browser impersonation to bypass Akamai/Cloudflare.
    """
    
    def extract(self, url: str) -> ProductData:
        try:
            from curl_cffi import requests as crequests
            
            # Clean URL
            url_clean = url.split('?')[0]
            
            logger.info(f"JioMart Extraction Started: {url_clean}")
            
            headers = {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
                'Accept-Language': 'en-US,en;q=0.9',
            }
            
            # Use Chrome impersonation
            resp = crequests.get(url_clean, headers=headers, impersonate="chrome110", timeout=20)
            
            if resp.status_code == 403:
                logger.warning("JioMart returned 403 Forbidden. Bot detection triggered.")
                # We could implement fallbacks here later (Google Cache etc)
                
            if resp.status_code != 200:
                raise Exception(f"Failed to fetch page: {resp.status_code}")
                
            return self._parse_html(resp.text, url_clean)

        except Exception as e:
            logger.error(f"JioMart Extraction Error: {str(e)}")
            raise e

    def _parse_html(self, html: str, url: str) -> Optional[ProductData]:
        """Parse JioMart HTML for product data."""
        soup = BeautifulSoup(html, 'lxml')

        # Priority 0: Next.js data (__NEXT_DATA__)
        try:
            next_data = soup.find('script', {'id': '__NEXT_DATA__'})
            if next_data and next_data.string:
                data = json.loads(next_data.string)
                product = self._extract_from_next_state(data)
                if product:
                    return ProductData(
                        title=product.get('title') or product.get('name') or "",
                        price=product.get('price'),
                        image=product.get('image') or "",
                        store=Platform.JIOMART,
                        url=url,
                        currency='INR'
                    )
        except Exception:
            pass

        # Priority 0.5: Embedded state in scripts
        embedded = self._extract_from_embedded_state(soup)
        if embedded:
            return ProductData(
                title=embedded.get('title') or embedded.get('name') or "",
                price=embedded.get('price'),
                image=embedded.get('image') or "",
                store=Platform.JIOMART,
                url=url,
                currency='INR'
            )
        
        # Priority 1: JSON-LD (Rich Snippets)
        json_ld_tags = soup.find_all('script', type='application/ld+json')
        for tag in json_ld_tags:
            try:
                data = json.loads(tag.string)
                # JioMart often has a list or single object
                if isinstance(data, list):
                    # Look for Product type in list
                    for item in data:
                        if item.get('@type') == 'Product':
                            data = item
                            break
                            
                if isinstance(data, dict) and data.get('@type') == 'Product':
                    image_url = data.get('image', [""])[0] if isinstance(data.get('image'), list) else data.get('image', '')
                    # Try to upgrade image to high-res if it looks like a thumbnail
                    # JioMart pattern: /resize/420x420/ -> /original/
                    if image_url and "jiomart.com" in image_url:
                         image_url = re.sub(r'/resize/\d+x\d+/', '/original/', image_url)
                         
                    return ProductData(
                        title=data.get('name', ''),
                        price=self._price_from_offers(data.get('offers')),
                        image=image_url,
                        store=Platform.JIOMART,
                        url=url,
                        currency='INR'
                    )
            except: continue
            
        # Priority 2: Meta Tags (OpenGraph)
        og_title = soup.find("meta", attrs={"property": "og:title"})
        og_image = soup.find("meta", attrs={"property": "og:image"}) or \
                   soup.find("meta", attrs={"property": "og:image:secure_url"}) or \
                   soup.find("meta", attrs={"name": "twitter:image"})

        itemprop_title = soup.find("meta", attrs={"itemprop": "name"})
        itemprop_image = soup.find("meta", attrs={"itemprop": "image"})
        itemprop_price = soup.find("meta", attrs={"itemprop": "price"})
        
        # JioMart specific price meta
        price_meta = soup.find("meta", attrs={"property": "product:price:amount"}) or \
                     soup.find("meta", attrs={"property": "og:price:amount"}) or \
                     soup.find("meta", attrs={"name": "og:price:amount"})
        
        img = og_image.get("content", "") if og_image else ""
        if img:
             # Try high-res upgrade on OG image too
             img = re.sub(r'/resize/\d+x\d+/', '/original/', img)
        
        # Priority 3: HTML Regex Fallback for Price
        price = None
        if price_meta and price_meta.get("content"):
             try:
                 price = float(price_meta.get("content").replace(',', ''))
             except Exception:
                 price = None
        elif itemprop_price and itemprop_price.get("content"):
             try:
                 price = float(itemprop_price.get("content").replace(',', ''))
             except Exception:
                 price = None
        else:
             # Look for price in text
             # <span class="price"> ₹ 10 </span>
             # <div class="final-price"> ₹ 10 </div>
             price_tags = soup.find_all(class_=lambda x: x and ('price' in x.lower() or 'final' in x.lower()))
             for tag in price_tags:
                 text = tag.get_text().strip()
                 match = re.search(r'(?:₹|Rs\.?)\s*(\d+(?:\.\d+)?)', text)
                 if match:
                     price = float(match.group(1))
                     break

        title_fallback = None
        if og_title and og_title.get("content"):
            title_fallback = og_title.get("content")
        elif itemprop_title and itemprop_title.get("content"):
            title_fallback = itemprop_title.get("content")

        if title_fallback:
            return ProductData(
                title=title_fallback,
                price=price,
                image=img or (itemprop_image.get("content") if itemprop_image else ""),
                store=Platform.JIOMART,
                url=url,
                currency='INR'
            )
            
        # Priority 4: Regex fallback from HTML
        try:
            if not price:
                match = re.search(r'"price"\s*:\s*"?(\d+(?:\.\d+)?)"?', html)
                if match:
                    price = float(match.group(1))

            if not img:
                img_match = re.search(r'https?://[^\s"\']+jiomart[^"\']+\.(?:jpg|jpeg|png|webp)', html, re.IGNORECASE)
                if img_match:
                    img = img_match.group(0)
        except Exception:
            pass

        if title_fallback or img or price:
            return ProductData(
                title=title_fallback or "",
                price=price,
                image=img,
                store=Platform.JIOMART,
                url=url,
                currency='INR'
            )

        return None

    def _price_from_offers(self, offers) -> Optional[float]:
        """Parse price from JSON-LD offers field."""
        try:
            if not offers:
                return None
            if isinstance(offers, list):
                for item in offers:
                    if isinstance(item, dict) and item.get('price'):
                        return float(item.get('price'))
            if isinstance(offers, dict) and offers.get('price'):
                return float(offers.get('price'))
        except Exception:
            return None
        return None

    def _extract_from_next_state(self, data: dict) -> Optional[dict]:
        """Extract product fields from Next.js state."""
        try:
            page_props = data.get('props', {}).get('pageProps', {}) or data.get('pageProps', {})
            init_state = page_props.get('initialState', {}) if isinstance(page_props, dict) else {}
            product = (
                init_state.get('product', {}).get('productDetails', {}) or
                init_state.get('productDetails', {}) or
                data.get('product', {}).get('productDetails', {}) or
                data.get('productDetails', {})
            )

            if not product:
                # Deep search
                def find_val(data_in, target_key):
                    if isinstance(data_in, dict):
                        for k, v in data_in.items():
                            if k == target_key:
                                return v
                            res = find_val(v, target_key)
                            if res is not None:
                                return res
                    elif isinstance(data_in, list):
                        for item in data_in:
                            res = find_val(item, target_key)
                            if res is not None:
                                return res
                    return None

                name = find_val(data, 'name') or find_val(data, 'title')
                price_val = find_val(data, 'price') or find_val(data, 'discountPrice')
                image = find_val(data, 'image') or find_val(data, 'images')
                return {
                    'name': name,
                    'price': float(price_val) if price_val else None,
                    'image': self._normalize_image(image)
                }

            images = product.get('images', [])
            image = product.get('mainImage') or (images[0] if images else None) or product.get('image')
            price_val = product.get('price') or product.get('discountPrice') or product.get('finalPrice')
            return {
                'name': product.get('name'),
                'title': product.get('title'),
                'price': float(price_val) if price_val else None,
                'image': self._normalize_image(image)
            }
        except Exception:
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

    def _extract_from_embedded_state(self, soup: BeautifulSoup) -> Optional[dict]:
        """Parse window.__INITIAL_STATE__ / __PRELOADED_STATE__ blobs."""
        try:
            scripts = soup.find_all('script')
            for script in scripts:
                if not script.string:
                    continue
                text = script.string
                if 'window.__INITIAL_STATE__' in text or 'window.__PRELOADED_STATE__' in text:
                    match = re.search(r'window\.__(?:INITIAL|PRELOADED)_STATE__\s*=\s*(\{.*?\});', text, re.DOTALL)
                    if not match:
                        match = re.search(r'window\.__(?:INITIAL|PRELOADED)_STATE__\s*=\s*(\{.*)', text, re.DOTALL)
                    if match:
                        json_str = match.group(1).strip().rstrip(';')
                        data = json.loads(json_str)
                        product = self._extract_from_next_state(data)
                        if product:
                            return product
        except Exception:
            return None
        return None

    def extract_rich(self, url: str):
        """Extract rich, comprehensive product data. Delegates to the centralized rich extractor."""
        from extractors.rich_extractors import jiomart_extract_rich
        return jiomart_extract_rich(self, url)

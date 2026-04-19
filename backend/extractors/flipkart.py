"""Flipkart extractor with multiple extraction strategies."""
import json
import re
from typing import Optional, Dict, Any, List
from .base import BaseExtractor
from models import ProductData, Platform
import logging

logger = logging.getLogger(__name__)


class FlipkartExtractor(BaseExtractor):
    """Extract product data from Flipkart using multiple strategies."""
    
    def extract(self, url: str) -> ProductData:
        """
        Extract product data using multiple strategies.
        
        Strategies (in order):
        1. Meta tags (og:*, twitter:*)
        2. JSON-LD structured data
        3. Page title parsing
        4. HTML element scraping (multiple selectors)
        5. Script tag JSON parsing
        6. Regex pattern matching
        """
        soup = self.fetch_page(url)
        if not soup:
            raise Exception("Failed to fetch Flipkart product page")
        
        # Try all strategies for each field
        title = self._extract_title_multi_strategy(soup)
        image = self._extract_image_multi_strategy(soup)
        price = self._extract_price_multi_strategy(soup)
        
        if not title:
            raise Exception("Could not extract product title")
        if not image:
            raise Exception("Could not extract product image")
        
        logger.info(f"Extracted - Title: {title[:50]}..., Price: {price}, Image: {image[:50]}...")
        
        return ProductData(
            title=title,
            image=self._ensure_https(image),
            price=price,
            currency="INR",
            store=Platform.FLIPKART,
            url=url
        )
    
    def _extract_title_multi_strategy(self, soup) -> Optional[str]:
        """Try multiple strategies to extract title with early exit."""
        # Strategy 1: Meta tags (fastest)
        title = self._title_from_meta(soup)
        if title and len(title) > 5:
            return title
        
        # Strategy 2: JSON-LD (cached, reliable)
        title = self._title_from_jsonld(soup)
        if title and len(title) > 5:
            return title
        
        # Strategy 3: Page title
        title = self._title_from_page_title(soup)
        if title and len(title) > 5:
            return title
        
        # Strategy 4: HTML elements
        title = self._title_from_html_elements(soup)
        if title and len(title) > 5:
            return title
        
        # Strategy 5: Scripts (last resort)
        title = self._title_from_scripts(soup)
        if title and len(title) > 5:
            return title
        
        return None
    
    def _extract_image_multi_strategy(self, soup) -> Optional[str]:
        """Try multiple strategies to extract image with early exit."""
        # Strategy 1: Meta tags (fastest)
        image = self._image_from_meta(soup)
        if image and 'http' in image:
            return image
        
        # Strategy 2: JSON-LD (cached, reliable)
        image = self._image_from_jsonld(soup)
        if image and 'http' in image:
            return image
        
        # Strategy 3: HTML elements (most common)
        image = self._image_from_html_elements(soup)
        if image and 'http' in image:
            return image
        
        # Strategy 4: Scripts (last resort)
        image = self._image_from_scripts(soup)
        if image and 'http' in image:
            return image
        
        return None
    
    def _extract_price_multi_strategy(self, soup) -> Optional[float]:
        """Try multiple strategies to extract price with early exit."""
        # Strategy 1: HTML elements (most reliable for Flipkart)
        price = self._price_from_html_elements(soup)
        if price and price > 100:
            return price
        
        # Strategy 2: JSON-LD (cached)
        price = self._price_from_jsonld(soup)
        if price and price > 100:
            return price
        
        # Strategy 3: Meta tags
        price = self._price_from_meta(soup)
        if price and price > 100:
            return price
        
        # Strategy 4: Scripts
        price = self._price_from_scripts(soup)
        if price and price > 100:
            return price
        
        # Strategy 5: Regex (last resort)
        price = self._price_from_regex(soup)
        if price and price > 100:
            return price
        
        return None
    
    # ========== TITLE STRATEGIES ==========
    
    def _title_from_meta(self, soup) -> Optional[str]:
        """Strategy 1: Extract from meta tags."""
        meta = soup.find('meta', {'itemprop': 'name'})
        if meta and meta.get('content'):
            return self.clean_text(meta['content'])
        for prop in ['og:title', 'twitter:title']:
            meta = soup.find('meta', {'property': prop}) or soup.find('meta', {'name': prop})
            if meta and meta.get('content'):
                return self.clean_text(meta['content'])
        return None
    
    def _title_from_jsonld(self, soup) -> Optional[str]:
        """Strategy 2: Extract from JSON-LD (cached)."""
        data = self._get_product_jsonld(soup)
        if data and 'name' in data:
            return self.clean_text(data['name'])
        return None
    
    def _title_from_page_title(self, soup) -> Optional[str]:
        """Strategy 3: Parse from page title."""
        title_tag = soup.find('title')
        if title_tag:
            text = self.clean_text(title_tag.get_text())
            # Remove "- Flipkart.com" suffix
            text = re.sub(r'\s*-\s*Flipkart\.com.*$', '', text, flags=re.IGNORECASE)
            if len(text) > 5:
                return text
        return None
    
    def _title_from_html_elements(self, soup) -> Optional[str]:
        """Strategy 4: Extract from HTML elements."""
        selectors = [
            ('span', {'class': 'B_NuCI'}),
            ('h1', {'class': 'yhB1nd'}),
            ('span', {'class': 'VU-ZEz'}),
            ('h1', {'class': '_35KyD6'}),
            ('span', {'class': 'G6XhRU'}),
        ]
        
        for tag, attrs in selectors:
            elem = soup.find(tag, attrs)
            if elem:
                return self.clean_text(elem.get_text())
        
        # Try any h1
        h1 = soup.find('h1')
        if h1:
            text = self.clean_text(h1.get_text())
            if len(text) > 10:
                return text
        
        return None
    
    def _title_from_scripts(self, soup) -> Optional[str]:
        """Strategy 5: Parse from script tags (uses cached JSON-LD)."""
        # Use cached JSON-LD parsing from base class
        all_jsonld = self._parse_all_jsonld(soup)
        for data in all_jsonld:
            if isinstance(data, dict) and 'name' in data:
                return self.clean_text(data['name'])
        
        # Fallback: scan scripts for embedded JSON with common title keys
        scripts = self._parse_all_scripts(soup)
        title_keys = [
            'productTitle',
            'product_name',
            'productName',
            'title',
            'seoTitle',
        ]
        for script in scripts:
            for key in title_keys:
                # Look for "key":"value" with basic JSON string unescaping later
                match = re.search(rf'"{re.escape(key)}"\s*:\s*"([^"]+)"', script)
                if match:
                    raw = match.group(1)
                    try:
                        # Attempt to unescape JSON string safely
                        text = json.loads(f'"{raw}"')
                    except json.JSONDecodeError:
                        text = raw
                    text = self.clean_text(text)
                    if len(text) > 5:
                        return text
        return None
    
    # ========== IMAGE STRATEGIES ==========
    
    def _image_from_meta(self, soup) -> Optional[str]:
        """Strategy 1: Extract from meta tags."""
        for prop in ['og:image', 'twitter:image']:
            meta = soup.find('meta', {'property': prop}) or soup.find('meta', {'name': prop})
            if meta and meta.get('content'):
                return self._upgrade_image_quality(meta['content'])
        return None
    
    def _image_from_jsonld(self, soup) -> Optional[str]:
        """Strategy 2: Extract from JSON-LD (cached)."""
        data = self._get_product_jsonld(soup)
        if data and 'image' in data:
            img = data['image']
            if isinstance(img, str):
                return img
            elif isinstance(img, list) and len(img) > 0:
                return img[0]
        return None
    
    def _image_from_html_elements(self, soup) -> Optional[str]:
        """Strategy 3: Extract from HTML img elements."""
        selectors = [
            {'class': '_396cs4'},
            {'class': '_2r_T1I'},
            {'class': 'q6DClP'},
            {'class': '_2amPTt'},
            {'class': '_53J4C-'},
        ]
        
        for attrs in selectors:
            img = soup.find('img', attrs)
            if img:
                src = img.get('data-src') or img.get('src')
                if src:
                    return src
        
        # Try any img with product in alt
        for img in soup.find_all('img'):
            alt = img.get('alt', '').lower()
            if 'product' in alt or 'image' in alt:
                src = img.get('data-src') or img.get('src')
                if src and 'http' in src:
                    return src
        
        return None
    
    def _image_from_scripts(self, soup) -> Optional[str]:
        """Strategy 4: Parse from script tags."""
        scripts = soup.find_all('script')
        for script in scripts:
            if script.string:
                # Look for image URLs in scripts
                matches = re.findall(r'https?://[^\s"\']+\.(?:jpg|jpeg|png|webp)', script.string)
                if matches:
                    return matches[0]
        return None
    
    # ========== PRICE STRATEGIES ==========
    
    def _price_from_meta(self, soup) -> Optional[float]:
        """Strategy 1: Extract from meta tags."""
        for prop in ['og:price:amount', 'product:price:amount']:
            meta = soup.find('meta', {'property': prop})
            if meta and meta.get('content'):
                return self._parse_price_value(meta['content'])
        return None
    
    def _price_from_jsonld(self, soup) -> Optional[float]:
        """Strategy 2: Extract from JSON-LD (cached)."""
        data = self._get_product_jsonld(soup)
        if data and 'offers' in data:
            offers = data['offers']
            if isinstance(offers, dict) and 'price' in offers:
                return self._parse_price_value(offers['price'])
        return None
    
    def _price_from_html_elements(self, soup) -> Optional[float]:
        """Strategy 3: Extract from HTML elements."""
        selectors = [
            ('div', {'class': '_30jeq3'}),
            ('div', {'class': '_25b18c'}),
            ('div', {'class': '_16Jk6d'}),
            ('div', {'class': 'Nx9bqj'}),
            ('div', {'class': '_30jeq3 _16Jk6d'}),
            ('div', {'class': '_1vC4OE'}),
        ]
        
        for tag, attrs in selectors:
            elem = soup.find(tag, attrs)
            if elem:
                price = self.parse_price(elem.get_text())
                if price:
                    return price
        
        return None
    
    def _price_from_scripts(self, soup) -> Optional[float]:
        """Strategy 4: Parse from script tags."""
        scripts = soup.find_all('script')
        for script in scripts:
            if script.string:
                # Look for price patterns in scripts
                matches = re.findall(r'"price":\s*"?(\d+(?:,\d{3})*(?:\.\d{2})?)"?', script.string)
                for match in matches:
                    price = self._parse_price_value(match)
                    if price and price > 100:
                        return price
        return None
    
    def _price_from_regex(self, soup) -> Optional[float]:
        """Strategy 5: Regex pattern matching in page text."""
        text = soup.get_text()
        # Look for ₹ followed by numbers
        patterns = [
            r'₹\s*(\d{1,3}(?:,\d{3})*(?:\.\d{2})?)',
            r'Rs\.?\s*(\d{1,3}(?:,\d{3})*(?:\.\d{2})?)',
        ]
        
        for pattern in patterns:
            matches = re.findall(pattern, text)
            for match in matches:
                price = self._parse_price_value(match)
                if price and 100 < price < 10000000:  # Reasonable range
                    return price
        
        return None
    
    # ========== HELPER METHODS ==========
    
    # Removed - now using base class _get_product_jsonld() method
    
    def _parse_price_value(self, value) -> Optional[float]:
        """Parse price from string or number."""
        if isinstance(value, (int, float)):
            return float(value)
        if isinstance(value, str):
            return self.parse_price(value)
        return None
    
    @staticmethod
    def _ensure_https(url: str) -> str:
        """Ensure URL uses HTTPS protocol."""
        if url.startswith('//'):
            return 'https:' + url
        elif url.startswith('http://'):
            return url.replace('http://', 'https://', 1)
        return url
    
    @staticmethod
    def _upgrade_image_quality(url: str) -> str:
        """Upgrade Flipkart image to high resolution."""
        # Flipkart image URLs have format: /image/300/300/...
        # Replace with larger size for better quality
        url = url.replace('/image/300/300/', '/image/832/832/')
        url = url.replace('/image/200/200/', '/image/832/832/')
        url = url.replace('/image/128/128/', '/image/832/832/')
        
        # Ensure HTTPS
        if url.startswith('//'):
            return 'https:' + url
        elif url.startswith('http://'):
            return url.replace('http://', 'https://', 1)
        return url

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
        for key in ['productUrl', 'relativeProductUrl', 'url', 'canonicalUrl', 'productLink', 'product_url', 'pdpUrl', 'seoUrl']:
            val = obj.get(key)
            if isinstance(val, str) and val.strip():
                url = val.strip()
                if url.startswith('//'):
                    url = 'https:' + url
                if url.startswith('/'):
                    url = 'https://www.flipkart.com' + url
                if 'flipkart.com' in url or '/p/' in url or 'pid=' in url:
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
                        image = self._ensure_https(self._upgrade_image_quality(image)) if image else ""
                        results.append(ProductData(
                            title=title,
                            image=image,
                            price=price,
                            currency="INR",
                            store=Platform.FLIPKART,
                            url=url
                        ))
                for v in obj.values():
                    walk(v)
            elif isinstance(obj, list):
                for item in obj:
                    walk(item)
        walk(data)

    def _search_from_embedded_json(self, soup) -> list[ProductData]:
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
        """Search Flipkart for products."""
        import urllib.parse
        encoded_query = urllib.parse.quote_plus(query)
        search_url = f"https://www.flipkart.com/search?q={encoded_query}&sort=price_asc" # Sort by price low to high
        
        soup = self.fetch_page(search_url)
        if not soup:
            return []

        # Try embedded JSON data first (more reliable)
        results = [] # self._search_from_embedded_json(soup)
        if len(results) >= 5:
            return results
        
        # Strategy: Find all divs with data-id (Flipkart standard for product cards)
        items = soup.find_all('div', attrs={'data-id': True})
        
        # Fallback: finding specific classes
        if not items:
            items_v = soup.find_all('div', {'class': '_1AtVbE'})
            items_g = soup.find_all('div', {'class': '_1xHGtK'})
            items = items_v + items_g
        
        count = len(results)
        for item in items:
            if count >= 5: break
            try:
                link_elem = item.find('a', {'class': '_1fQZEK'}) or \
                            item.find('a', {'class': 's1Q9rs'}) or \
                            item.find('a', {'class': 'IRpwTa'}) or \
                            item.find('a')

                # Image & Title from Image Alt (Best for Full Name)
                img_elem = item.find('img')
                # Try finding specific product image class
                if not img_elem:
                     img_elem = item.find('img', {'class': '_396cs4'})
                
                title = ""
                image = ""
                
                if img_elem:
                    image = img_elem.get('data-src') or img_elem.get('src') or ""
                    if not image:
                        srcset = img_elem.get('data-srcset') or img_elem.get('srcset') or ""
                        if srcset:
                            image = srcset.split(',')[-1].split()[0]
                    # Alt text is usually the full product title
                    title = img_elem.get('alt', '')
                
                # If image alt didn't give title, try text elements
                if not title or len(title) < 5:
                    title_elem = item.find('div', {'class': '_4rR01T'}) or \
                                 item.find('a', {'class': 's1Q9rs'}) or \
                                 item.find('a', {'class': 'IRpwTa'}) or \
                                 item.find('div', {'class': '_2WkVRV'}) # Brand name
                                 
                    if title_elem:
                        title = self.clean_text(title_elem.get_text())

                # Attribute fallbacks
                if not title or len(title) < 5:
                    if link_elem and (link_elem.get('title') or link_elem.get('aria-label')):
                        title = self.clean_text(link_elem.get('title') or link_elem.get('aria-label') or "")
                if (not title or len(title) < 5) and img_elem:
                    title = self.clean_text(img_elem.get('alt', '') or img_elem.get('title', '') or "")
                
                if not title: continue

                # URL
                # If the item itself is an 'a' tag (unlikely for data-id div)
                if not link_elem: continue
                url_path = link_elem.get('href')
                if not url_path: continue
                url = "https://www.flipkart.com" + url_path
                
                # Image cleanup
                image = self._ensure_https(self._upgrade_image_quality(image))
                if 'svg' in image or not image:
                     # Try lazy load src
                     if img_elem:
                         image = img_elem.get('data-src') or image

                # Price
                price = 0.0
                price_elem = item.find('div', {'class': '_30jeq3'})
                if price_elem:
                    price = self.parse_price(price_elem.get_text())
                
                if not price:
                     # Regex fallback
                     match = re.search(r'₹([\d,]+)', item.get_text())
                     if match:
                         price = self.parse_price(match.group(1))

                if title and url:
                    results.append(ProductData(
                        title=title,
                        image=image,
                        price=price if price and price > 0 else None,
                        currency="INR",
                        store=Platform.FLIPKART,
                        url=url
                    ))
                    count += 1
            except Exception as e:
                logger.error(f"Error parsing specific Flipkart search result: {e}")
                continue
                
        return results

    def extract_rich(self, url: str):
        """Extract rich, comprehensive product data. Delegates to the centralized rich extractor."""
        from extractors.rich_extractors import flipkart_extract_rich
        return flipkart_extract_rich(self, url)

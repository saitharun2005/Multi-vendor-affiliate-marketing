"""Meesho product data extractor - Master Hydra Edition."""
import json
import logging
import random
import re
import time
import urllib.parse
from typing import Optional, List, Dict
from bs4 import BeautifulSoup
from models import ProductData, Platform
from extractors.base import BaseExtractor

logger = logging.getLogger(__name__)

class MeeshoExtractor(BaseExtractor):
    """
    Extractor for Meesho product pages.
    Uses 'Defense in Depth' strategy with multiple detection bypasses and data recovery layers.
    """
    
    def extract(self, url: str) -> ProductData:
        try:
            from curl_cffi import requests as crequests
            start_time = time.monotonic()
            max_total_seconds = 5  # keep Meesho fast; avoid long multi-strategy probes
            
            # 1. Pre-parsing from URL (High reliability fallback)
            fallback_title = self._extract_title_from_url(url)
            pid = self._extract_pid_from_url(url)
            
            # Clean URL for matching
            url_clean = url.split('?')[0]
                
            logger.info(f"Meesho Master Extraction Started: {url_clean} (PID: {pid})")
            partial_data: Optional[ProductData] = None

            # Fast API attempt by PID (different logic, bypasses HTML)
            if pid:
                api_data = self._fetch_product_api(pid, url_clean)
                if api_data and api_data.title:
                    if api_data.image or api_data.price:
                        logger.info("SUCCESS with Meesho API endpoint!")
                        return api_data
                    partial_data = api_data

            # Layered Strategies
            # Keep this short and deterministic for speed
            strategies = [
                {
                    "name": "Chrome 131 Desktop Stealth",
                    "impersonate": "chrome110",
                    "headers": {
                        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
                        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7',
                        'Accept-Language': 'en-IN,en;q=0.9,en-US;q=0.8',
                        'Sec-Ch-Ua': '"Google Chrome";v="131", "Chromium";v="131", "Not_A Brand";v="24"',
                        'Sec-Ch-Ua-Mobile': '?0',
                        'Sec-Ch-Ua-Platform': '"Windows"',
                        'Sec-Fetch-Dest': 'document',
                        'Sec-Fetch-Mode': 'navigate',
                        'Sec-Fetch-Site': 'none',
                        'Sec-Fetch-User': '?1',
                        'Upgrade-Insecure-Requests': '1',
                    }
                },
                {
                    "name": "Twitterbot Preview",
                    "impersonate": "chrome110",
                    "headers": {
                        'User-Agent': 'Twitterbot/1.0',
                        'Accept': '*/*',
                    }
                }
            ]
            
            for strategy in strategies:
                if time.monotonic() - start_time > max_total_seconds:
                    logger.warning("Meesho extraction time budget exceeded. Falling back.")
                    break
                try:
                    logger.info(f"Trying Strategy: {strategy['name']}")
                    resp = crequests.get(
                        url_clean,
                        headers=strategy['headers'],
                        impersonate=strategy['impersonate'],
                        timeout=4
                    )
                    
                    if resp.status_code == 200:
                        # Detect Akamai Challenge but try to parse Meta tags anyway
                        is_challenge = "sec-bc-text-container" in resp.text or "challenge-page" in resp.text
                        
                        data = self._parse_html(resp.text, url_clean, is_challenge)
                        if data and data.title and "Access Restricted" not in data.title:
                            if data.image or data.price:
                                logger.info(f"SUCCESS with {strategy['name']}!")
                                return data
                            partial_data = data
                            
                    elif resp.status_code == 403:
                         logger.warning(f"403 Forbidden with {strategy['name']}")
                except Exception as e:
                    logger.warning(f"Error in {strategy['name']}: {e}")

            # 2. FINAL RECOVERY LAYER: URL Pattern Matching (fast)
            # Even if blocked, we return a product with the title extracted from the URL slug
            logger.info("Direct extraction failed. Using Buyhatke-style recovery logic.")
            
            # Construct Image URL without probing (fast path)
            fallback_image = ""
            if pid:
                fallback_image = f"https://images.meesho.com/images/products/{pid}/1_512.jpg"
            
            # Avoid slow external search engines; return without price if not available
            fallback_price = None

            if partial_data:
                if partial_data.title:
                    fallback_title = partial_data.title
                if partial_data.image:
                    fallback_image = partial_data.image
                if partial_data.price:
                    fallback_price = partial_data.price

            # Quick Next.js data attempt if missing fields and PID available
            if pid and (not fallback_price or not fallback_image):
                next_data = self._fetch_nextjs_data_fast(url_clean, pid)
                if next_data:
                    if not fallback_price and next_data.price:
                        fallback_price = next_data.price
                    if not fallback_image and next_data.image:
                        fallback_image = next_data.image
            
            return ProductData(
                title=fallback_title or "Meesho Product",
                price=fallback_price,
                image=fallback_image or "",
                store=Platform.MEESHO,
                url=url_clean,
                currency='INR'
            )

        except Exception as e:
            logger.error(f"Meesho Master Fatal Error: {str(e)}")
            raise e

    def _extract_title_from_url(self, url: str) -> Optional[str]:
        """Extract title from Meesho URL slug."""
        try:
            # Pattern: /TITLE-SLUG/p/PID
            match = re.search(r'/([^/]+)/p/', url)
            if match:
                slug = match.group(1)
                # Cleanup: muuchstac-ocean-face-wash -> Muuchstac Ocean Face Wash
                title = slug.replace('-', ' ').strip().title()
                return title
        except:
            pass
        return None

    def _extract_pid_from_url(self, url: str) -> Optional[str]:
        """Extract PID from Meesho URL."""
        try:
            match = re.search(r'/p/([a-zA-Z0-9]+)', url)
            return match.group(1) if match else None
        except:
            return None

    def _parse_html(self, html: str, url: str, is_challenge: bool) -> Optional[ProductData]:
        """Parse Meesho HTML with fallback heuristics."""
        soup = BeautifulSoup(html, 'lxml')

        # Priority 0: Next.js __NEXT_DATA__ (fast, structured)
        try:
            next_data_tag = soup.find('script', {'id': '__NEXT_DATA__'})
            if next_data_tag and next_data_tag.string:
                next_data = json.loads(next_data_tag.string)
                product = self._extract_from_next_state(next_data)
                if product:
                    return ProductData(
                        title=product.get('title') or product.get('name') or "",
                        price=product.get('price'),
                        image=product.get('image') or "",
                        store=Platform.MEESHO,
                        url=url,
                        currency='INR'
                    )
        except Exception:
            pass
        
        # Priority 1: Preloaded State (only if not a challenge page)
        if not is_challenge:
            scripts = soup.find_all('script')
            for script in scripts:
                if script.string and 'window.__PRELOADED_STATE__' in script.string:
                    try:
                        content = script.string.strip()
                        # Enhanced regex to capture everything after '=' until the next global assignment or end
                        match = re.search(r'window\.__PRELOADED_STATE__\s*=\s*(\{.*?\});\s*(?:window\.|<|\n|$)', content, re.DOTALL)
                        if not match:
                             # Fallback regex for simpler assignments
                             match = re.search(r'window\.__PRELOADED_STATE__\s*=\s*(.*)', content, re.DOTALL)
                             
                        if match:
                            json_str = match.group(1).strip()
                            if json_str.endswith(';'): json_str = json_str[:-1]
                            data = json.loads(json_str)
                            
                            product = self._extract_from_next_state(data) or {}
                            name = product.get('title') or product.get('name')
                            price_val = product.get('price')
                            image = product.get('image')
                                
                            if name:
                                return ProductData(
                                    title=name,
                                    price=float(price_val) if price_val else None,
                                    image=image or "",
                                    store=Platform.MEESHO,
                                    url=url,
                                    currency='INR'
                                )
                    except: pass

        # Priority 2: JSON-LD
        json_ld_tags = soup.find_all('script', type='application/ld+json')
        for tag in json_ld_tags:
            try:
                data = json.loads(tag.string)
                if isinstance(data, dict) and data.get('@type') == 'Product':
                    return ProductData(
                        title=data.get('name', ''),
                        price=float(data.get('offers', {}).get('price')) if data.get('offers') else None,
                        image=data.get('image', [""])[0] if isinstance(data.get('image'), list) else data.get('image', ''),
                        store=Platform.MEESHO,
                        url=url,
                        currency='INR'
                    )
            except: continue

        # Priority 3: Meta Tags (Works even on some blocked pages!)
        og_title = soup.find("meta", attrs={"property": "og:title"})
        og_image = soup.find("meta", attrs={"property": "og:image"}) or \
                   soup.find("meta", attrs={"name": "twitter:image"}) or \
                   soup.find("meta", attrs={"property": "og:image:secure_url"})
        og_price = soup.find("meta", attrs={"property": "product:price:amount"}) or \
                   soup.find("meta", attrs={"property": "og:price:amount"}) or \
                   soup.find("meta", attrs={"name": "og:price:amount"})
        
        og_desc = soup.find("meta", attrs={"property": "og:description"}) or \
                  soup.find("meta", attrs={"name": "description"})
        
        if og_title and og_title.get("content"):
            title_text = og_title.get("content")
            if title_text and "Meesho" != title_text.strip():
                # IMPROVED: Try to find price in description if not found elsewhere
                found_price = None
                if og_price and og_price.get("content"):
                    try:
                        found_price = float(og_price.get("content").replace(',', ''))
                    except Exception:
                        pass
                if og_desc and og_desc.get("content"):
                    desc = og_desc.get("content")
                    # Patterns: ₹599, Rs. 599, Rs 599, "Price: 599"
                    price_match = re.search(r'(?:₹|Rs\.?|Price:?)\s*(\d+(?:,\d+)?)', desc, re.IGNORECASE)
                    if price_match:
                        found_price = float(price_match.group(1).replace(',', ''))

                return ProductData(
                    title=title_text,
                    price=found_price,
                    image=og_image.get("content", "") if og_image else "",
                    store=Platform.MEESHO,
                    url=url,
                    currency='INR'
                )
                
        return None

    def _search_price_yahoo(self, query_term: str) -> Optional[float]:
        """Fallback: Search Yahoo/DDG for the product price."""
        if not query_term: return None
        from curl_cffi import requests as crequests
        
        # 1. Try Yahoo
        try:
            query = f"site:meesho.com {query_term}"
            url = "https://search.yahoo.com/search"
            resp = crequests.get(url, params={"p": query}, impersonate="chrome110", timeout=5)
            if resp.status_code == 200:
                prices = re.findall(r'(?:₹|Rs\.?)\s*(\d+(?:,\d+)?)', resp.text, re.IGNORECASE)
                if prices:
                    for p in prices:
                        val = float(p.replace(',', ''))
                        if val > 10: return val
        except Exception as e:
            logger.warning(f"Yahoo Price Search failed: {e}")

        # 2. Key Fallback: DuckDuckGo Lite (HTML)
        try:
            logger.info("Attempting DDG Lite for price...")
            url = "https://html.duckduckgo.com/html/"
            data = {'q': f"site:meesho.com {query_term}"}
            resp = crequests.post(url, data=data, headers={'User-Agent': 'Mozilla/5.0'}, timeout=5)
            if resp.status_code == 200:
                prices = re.findall(r'(?:₹|Rs\.?)\s*(\d+(?:,\d+)?)', resp.text, re.IGNORECASE)
                if prices:
                    for p in prices:
                        val = float(p.replace(',', ''))
                        if val > 10: return val
        except Exception as e:
            logger.warning(f"DDG Price Search failed: {e}")
            
        # 3. Last Resort: Bing (HTML)
        try:
            logger.info("Attempting Bing for price...")
            url = "https://www.bing.com/search"
            # Bing needs a slightly more real header
            headers = {
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
            }
            resp = crequests.get(url, params={"q": f"site:meesho.com {query_term}"}, headers=headers, impersonate="chrome110", timeout=5)
            if resp.status_code == 200:
                prices = re.findall(r'(?:₹|Rs\.?)\s*(\d+(?:,\d+)?)', resp.text, re.IGNORECASE)
                if prices:
                    for p in prices:
                        val = float(p.replace(',', ''))
                        if val > 10: return val
        except Exception as e:
            logger.warning(f"Bing Price Search failed: {e}")

        return None

    def _extract_from_next_state(self, data: dict) -> Optional[dict]:
        """Extract product fields from Meesho Next.js state structures."""
        try:
            # Common paths used by Meesho
            page_props = data.get('props', {}).get('pageProps', {}) or data.get('pageProps', {})
            init_state = page_props.get('initialState', {}) if isinstance(page_props, dict) else {}
            product = (
                init_state.get('product', {}).get('productDetails', {}) or
                init_state.get('productDetails', {}) or
                data.get('product', {}).get('productDetails', {}) or
                data.get('productDetails', {})
            )

            if not product:
                # Deep search for key fields as a last resort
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
                price_val = (
                    find_val(data, 'price') or
                    find_val(data, 'discountPrice') or
                    find_val(data, 'finalPrice') or
                    find_val(data, 'specialPrice') or
                    find_val(data, 'salePrice')
                )
                image = find_val(data, 'mainImage') or find_val(data, 'image') or find_val(data, 'images')
                return {
                    'name': name,
                    'price': float(price_val) if price_val else None,
                    'image': self._normalize_image(image)
                }

            images = product.get('images', [])
            image = product.get('mainImage') or (images[0] if images else None)
            price_val = (
                product.get('price') or
                product.get('discountPrice') or
                product.get('finalPrice') or
                product.get('specialPrice') or
                product.get('salePrice')
            )
            return {
                'name': product.get('name'),
                'title': product.get('title'),
                'price': float(price_val) if price_val else None,
                'image': self._normalize_image(image)
            }
        except Exception:
            return None

    def _fetch_nextjs_data_fast(self, url: str, pid: str) -> Optional[ProductData]:
        """Fetch data from Next.js API using buildId from page or homepage."""
        try:
            from curl_cffi import requests as crequests
            build_id = None

            # Try to get buildId from product page HTML (fast)
            try:
                resp = crequests.get(url, impersonate="chrome110", timeout=4)
                if resp.status_code == 200:
                    build_id = self._extract_build_id(resp.text)
            except Exception:
                pass

            # Fallback: fetch homepage for buildId
            if not build_id:
                try:
                    resp = crequests.get("https://www.meesho.com/", impersonate="chrome110", timeout=4)
                    if resp.status_code == 200:
                        build_id = self._extract_build_id(resp.text)
                except Exception:
                    pass

            if not build_id:
                return None

            # Extract slug from URL
            slug = "product"
            match = re.search(r'/([^/]+)/p/', url)
            if match:
                slug = match.group(1)

            json_url = f"https://www.meesho.com/_next/data/{build_id}/{slug}/p/{pid}.json"
            params = {"slug": [slug, "p", pid]}
            headers = {
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
                "x-nextjs-data": "1"
            }

            resp = crequests.get(json_url, params=params, headers=headers, impersonate="chrome110", timeout=4)
            if resp.status_code == 200:
                data = resp.json()
                product = self._extract_from_next_state(data)
                if product:
                    return ProductData(
                        title=product.get('title') or product.get('name') or "",
                        price=product.get('price'),
                        image=product.get('image') or "",
                        store=Platform.MEESHO,
                        url=url,
                        currency='INR'
                    )
        except Exception as e:
            logger.warning(f"Next.js fast extraction failed: {e}")
        return None

    def _extract_build_id(self, html: str) -> Optional[str]:
        """Extract Next.js buildId from HTML."""
        try:
            match = re.search(r'"buildId":"([^"]+)"', html)
            if match:
                return match.group(1)
        except Exception:
            return None
        return None

    def _fetch_product_api(self, pid: str, url: str) -> Optional[ProductData]:
        """Try Meesho's internal JSON APIs by PID."""
        try:
            from curl_cffi import requests as crequests
            endpoints = [
                f"https://www.meesho.com/api/v1/product/{pid}",
                f"https://www.meesho.com/api/v1/products/{pid}",
                f"https://www.meesho.com/api/v1/catalogs/{pid}",
                f"https://www.meesho.com/api/v1/catalog/{pid}",
                f"https://www.meesho.com/api/v1/pdp/{pid}",
                f"https://www.meesho.com/api/v1/products?product_id={pid}",
                f"https://www.meesho.com/api/v2/product/{pid}",
                f"https://www.meesho.com/api/v2/products/{pid}",
                f"https://www.meesho.com/api/v2/catalogs/{pid}",
                f"https://www.meesho.com/api/v2/catalog/{pid}",
            ]

            headers = {
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
                "Accept": "application/json, text/plain, */*",
                "Referer": url,
            }

            for ep in endpoints:
                try:
                    resp = crequests.get(ep, headers=headers, impersonate="chrome110", timeout=4)
                    if resp.status_code != 200:
                        continue
                    data = resp.json()
                    product = self._extract_from_next_state(data) or self._extract_from_api_payload(data)
                    if product:
                        return ProductData(
                            title=product.get('title') or product.get('name') or "",
                            price=product.get('price'),
                            image=product.get('image') or "",
                            store=Platform.MEESHO,
                            url=url,
                            currency='INR'
                        )
                except Exception:
                    continue
        except Exception as e:
            logger.warning(f"Meesho API extraction failed: {e}")
        return None

    def _extract_from_api_payload(self, data: dict) -> Optional[dict]:
        """Extract product fields from generic API JSON."""
        try:
            # Common nesting patterns
            candidates = []
            if isinstance(data, dict):
                candidates.extend([
                    data.get('data'),
                    data.get('product'),
                    data.get('product_details'),
                    data.get('productDetails'),
                    data.get('catalog'),
                    data.get('catalog_details'),
                    data.get('catalogDetails'),
                ])

            for c in candidates:
                if isinstance(c, dict):
                    name = c.get('name') or c.get('title')
                    price_val = (
                        c.get('price') or c.get('discountPrice') or c.get('finalPrice') or
                        c.get('specialPrice') or c.get('salePrice')
                    )
                    image = c.get('mainImage') or c.get('image') or c.get('images')
                    return {
                        'name': name,
                        'price': float(price_val) if price_val else None,
                        'image': self._normalize_image(image)
                    }

            # Deep search as fallback
            return self._extract_from_next_state(data)
        except Exception:
            return None

    def _normalize_image(self, image_val) -> Optional[str]:
        """Normalize image field into a URL string."""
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

    def _search_image_bing(self, pid: str) -> Optional[str]:
        """Search Bing Images for the PID."""
        try:
            from curl_cffi import requests as crequests
            url = "https://www.bing.com/images/search"
            # Strict query to avoid random images
            params = {"q": f"meesho {pid}", "form": "HDRSC2", "first": "1"}
            headers = {
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
            }
            resp = crequests.get(url, params=params, headers=headers, impersonate="chrome110", timeout=5)
            if resp.status_code == 200:
                # Look for meesho.com image URLs
                # Regex for https://images.meesho.com/images/products/...
                matches = re.findall(r'(https://images\.meesho\.com/images/products/[^"\'\s&]+)', resp.text)
                if matches:
                    # Return the first one (most relevant)
                    img = matches[0]
                    # Cleanup strictly
                    if img.endswith('.jpg') or img.endswith('.png') or img.endswith('.jpeg') or img.endswith('.webp'):
                         return img
                    else:
                         # Sometimes it captures extra params, strip them
                         base_img = img.split('.jpg')[0] + '.jpg'
                         return base_img
        except Exception as e:
            logger.warning(f"Bing Image Search failed: {e}")
        except Exception as e:
            logger.warning(f"Bing Image Search failed: {e}")
        return None

    def _fetch_nextjs_data(self, url: str, pid: str) -> Optional[ProductData]:
        """Fetch data from internal Next.js `_next/data` API."""
        try:
             # 1. Get Build ID from Google Cache
             from curl_cffi import requests as crequests
             build_id = None
             try:
                 cache_url = "http://webcache.googleusercontent.com/search?q=cache:https://www.meesho.com/"
                 resp = crequests.get(cache_url, headers={"User-Agent": "Mozilla/5.0"}, timeout=5)
                 match = re.search(r'"buildId":"([^"]+)"', resp.text)
                 if match:
                     build_id = match.group(1)
             except: pass
             
             if not build_id:
                 # Try hardcoded recent build ID guess (often static for days)
                 # This is a risky guess but better than nothing
                 build_id = "v2_s1" 
             
             # 2. Construct JSON URL
             # /_next/data/{buildId}/p/{pid}.json
             # Need to handle the slug part correctly. 
             # Pattern: https://www.meesho.com/_next/data/{buildId}/{slug}/p/{pid}.json?slug={slug}&slug=p&slug={pid}
             
             # Extract slug from URL
             slug = "product"
             match = re.search(r'/([^/]+)/p/', url)
             if match: slug = match.group(1)
             
             json_url = f"https://www.meesho.com/_next/data/{build_id}/{slug}/p/{pid}.json"
             params = {"slug": [slug, "p", pid]}
             
             logger.info(f"Hitting Next.js API: {json_url}")
             
             headers = {
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
                "x-nextjs-data": "1"
             }
             
             resp = crequests.get(json_url, params=params, headers=headers, impersonate="chrome110", timeout=5)
             if resp.status_code == 200:
                 data = resp.json()
                 # Traverse: pageProps -> initialState -> product -> productDetails
                 page_props = data.get('pageProps', {})
                 init_state = page_props.get('initialState', {})
                 p_details = init_state.get('product', {}).get('productDetails', {})
                 
                 if not p_details:
                      # Try alternate path
                      p_details = init_state.get('productDetails', {})
                 
                 if p_details:
                     title = p_details.get('name')
                     price = p_details.get('price') or p_details.get('discountPrice')
                     images = p_details.get('images', [])
                     img = images[0] if images else None
                     
                     return ProductData(
                         title=title,
                         price=float(price) if price else None,
                         image=img,
                         store=Platform.MEESHO,
                         url=url,
                         currency='INR'
                     )
        except Exception as e:
            logger.warning(f"Next.js API Extraction failed: {e}")
        return None

    def extract_rich(self, url: str):
        """Extract rich, comprehensive product data. Delegates to the centralized rich extractor."""
        from extractors.rich_extractors import meesho_extract_rich
        return meesho_extract_rich(self, url)

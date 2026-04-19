"""Ajio product data extractor."""
import json
import logging
import random
import time
import re
from typing import Optional, List, Dict
from bs4 import BeautifulSoup
from models import ProductData, Platform
from extractors.base import BaseExtractor

logger = logging.getLogger(__name__)

class AjioExtractor(BaseExtractor):
    """
    Extractor for Ajio product pages.
    Uses Mobile App API impersonation which is more reliable than web scraping.
    """
    
    def extract(self, url: str) -> ProductData:
        try:
            from curl_cffi import requests as crequests
            
            # 1. Clean URL
            if url.endswith('?'):
                url = url[:-1]
                
            # 2. Extract PID
            pid = None
            match = re.search(r'/p/([a-zA-Z0-9_]+)', url)
            if match:
                pid = match.group(1)

            logger.info(f"Ajio Extraction Started for PID: {pid}")

            # STRATEGY 1: Mobile App API (Most Reliable)
            if pid:
                api_url = f"https://www.ajio.com/api/p/{pid}"
                try:
                    logger.info(f"Strategy 1: Mobile API {api_url}")
                    # Mobile App Headers - Mimicking Ajio iOS App
                    mobile_headers = {
                        'User-Agent': 'Ajio/9.1.0 (com.ril.ajio; build:910; iOS 16.0.0) Alamofire/5.6.2',
                        'x-user-agent': 'Ajio/9.1.0 (com.ril.ajio; build:910; iOS 16.0.0) Alamofire/5.6.2',
                        'platform': 'M',
                        'isMobile': 'true',
                        'Accept': 'application/json'
                    }
                    resp = crequests.get(
                        api_url,
                        impersonate="safari15_3",
                        headers=mobile_headers,
                        timeout=10
                    )
                    if resp.status_code == 200:
                        data = resp.json()
                        # The product data can be top-level or inside productDetails
                        details = data.get('productDetails') or data
                        if 'name' in details:
                            logger.info("Mobile API Success!")
                            return self._parse_json(details, url, data) # Pass whole data for image searching
                except Exception as e:
                    logger.warning(f"Mobile API Strategy failed: {e}")

            # STRATEGY 2: Web HTML Scraping (Fallback)
            strategies = [
                {
                    "name": "Chrome 120",
                    "impersonate": "chrome120", 
                    "headers": {
                        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                        'Upgrade-Insecure-Requests': '1'
                    }
                },
                {
                    "name": "Safari 15.3",
                    "impersonate": "safari15_3",
                    "headers": {
                         'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.3 Safari/605.1.15',
                         'Upgrade-Insecure-Requests': '1'
                    }
                }
            ]
            
            random.shuffle(strategies)
            
            for strategy in strategies:
                try:
                    logger.info(f"Strategy HTML: {strategy['name']}")
                    resp = crequests.get(
                        url, 
                        impersonate=strategy['impersonate'], 
                        timeout=15,
                        headers=strategy['headers']
                    )
                    
                    if resp.status_code == 200:
                        data = self._parse_html(resp.content, url)
                        if data: 
                            logger.info(f"HTML Success with {strategy['name']}!")
                            return data
                except Exception as e:
                    logger.warning(f"Strategy {strategy['name']} error: {e}")

            # If all strategies failed
            logger.error("All Ajio strategies exhausted.")
            return ProductData(
                title="Ajio Product (Entry blocked - Access Manual)",
                price=None,
                image="",
                store=Platform.AJIO,
                url=url,
                currency='INR'
            )

        except ImportError:
            logger.error("curl_cffi missing")
            raise Exception("Missing dependency: curl_cffi")
        except Exception as e:
            logger.error(f"Ajio Fatal Error: {str(e)}")
            raise e

    def _fetch_ajio_api_product(self, url: str):
        """
        Fetch product data from Ajio Mobile API. Returns (product_details_dict, full_response_dict) or (None, None).
        Used by rich extraction so we get data even when HTML is SPA shell.
        """
        try:
            from curl_cffi import requests as crequests
            if url.endswith('?'):
                url = url[:-1]
            pid = None
            match = re.search(r'/p/([a-zA-Z0-9_]+)', url)
            if match:
                pid = match.group(1)
            if not pid:
                return None, None
            api_url = f"https://www.ajio.com/api/p/{pid}"
            mobile_headers = {
                'User-Agent': 'Ajio/9.1.0 (com.ril.ajio; build:910; iOS 16.0.0) Alamofire/5.6.2',
                'x-user-agent': 'Ajio/9.1.0 (com.ril.ajio; build:910; iOS 16.0.0) Alamofire/5.6.2',
                'platform': 'M',
                'isMobile': 'true',
                'Accept': 'application/json'
            }
            resp = crequests.get(
                api_url,
                impersonate="safari15_3",
                headers=mobile_headers,
                timeout=10
            )
            if resp.status_code != 200:
                return None, None
            data = resp.json()
            details = data.get('productDetails') or data
            if not details or not details.get('name'):
                return None, None
            return details, data
        except Exception as e:
            logger.warning(f"Ajio API fetch for rich failed: {e}")
            return None, None

    def _fix_image_quality(self, image_url: str) -> str:
        """Upgrade low-res Ajio images to high-res."""
        if not image_url:
            return ""
        
        # Pattern 1: Simple resolution like 473x593 or 103x128
        image_url = re.sub(r'\d{3}x\d{3}', '1080x1440', image_url)
        
        # Pattern 2: WxH format like -78Wx98H- or -473Wx593H-
        # We replace it with the maximum available resolution known
        image_url = re.sub(r'-\d+Wx\d+H-', '-1117Wx1400H-', image_url)
        
        return image_url

    def _parse_json(self, details: dict, url: str, full_data: dict = None) -> ProductData:
        """Helper to parse Ajio JSON structure."""
        name = details.get('name', '')
        # Price calculation
        price_val = 0
        price_data = details.get('price', {})
        if isinstance(price_data, dict):
            price_val = price_data.get('discountedPrice') or price_data.get('value') or 0
        else:
            price_val = price_data or 0
        
        image_url = ""
        # Check full data for high-res image formats first
        source_data = full_data if full_data else details
        images = source_data.get('images', [])
        
        if images:
            best_img = None
            # Priority list for Ajio image formats
            priorities = ['superZoomPdp', 'product', 'mobileProductListingImage']
            
            for fmt in priorities:
                for img in images:
                    if isinstance(img, dict) and img.get('format') == fmt:
                        best_img = img
                        break
                if best_img: break
                
            if not best_img:
                best_img = images[0]

            if isinstance(best_img, dict):
                image_url = best_img.get('url', '')
            else:
                image_url = best_img
        
        # Apply manual quality fix as a secondary layer
        image_url = self._fix_image_quality(image_url)

        return ProductData(
            title=name,
            price=float(price_val) if price_val else None,
            image=image_url,
            store=Platform.AJIO,
            url=url,
            currency='INR'
        )

    def _parse_html(self, content: bytes, url: str) -> Optional[ProductData]:
        """Helper to extract data from HTML content."""
        soup = BeautifulSoup(content, 'lxml')
        
        # 1. Try JSON-LD
        json_ld = soup.find('script', type='application/ld+json')
        if json_ld and json_ld.string:
            try:
                data = json.loads(json_ld.string)
                if isinstance(data, dict) and data.get('@type') == 'Product':
                    name = data.get('name')
                    price = None
                    offers = data.get('offers')
                    if isinstance(offers, dict):
                         price = offers.get('price')
                    
                    image = data.get('image')
                    if isinstance(image, list) and image:
                        image = image[0]
                    
                    if name:
                        return ProductData(
                             title=name,
                             price=float(price) if price else None,
                             image=self._fix_image_quality(image or ""),
                             store=Platform.AJIO,
                             url=url,
                             currency='INR'
                        )
            except:
                pass

        # 2. Try window.__PRELOADED_STATE__
        scripts = soup.find_all('script')
        for script in scripts:
            if script.string and 'window.__PRELOADED_STATE__' in script.string:
                try:
                    content = script.string.strip()
                    start_marker = "window.__PRELOADED_STATE__ ="
                    start_index = content.find(start_marker)
                    if start_index != -1:
                        json_str = content[start_index + len(start_marker):].strip()
                        if json_str.endswith(';'):
                            json_str = json_str[:-1]
                        data = json.loads(json_str)
                        if 'product' in data and 'productDetails' in data['product']:
                            return self._parse_json(data['product']['productDetails'], url, data)
                except:
                    pass
        
        return self._extract_from_meta_local(soup, url)

    def _extract_from_meta_local(self, soup: BeautifulSoup, url: str) -> ProductData:
        """Fallback extraction using meta tags."""
        title = ""
        og_title = soup.find("meta", property="og:title")
        if og_title:
            title = og_title.get("content", "")
        
        image = ""
        og_image = soup.find("meta", property="og:image")
        if og_image:
            image = og_image.get("content", "")
            image = self._fix_image_quality(image)

        return ProductData(
            title=title or "Ajio Product",
            price=None,
            image=image,
            store=Platform.AJIO,
            url=url,
            currency='INR'
        )

    def search(self, query: str) -> list[ProductData]:
        """Search Ajio using their internal API endpoint."""
        import urllib.parse
        results: list[ProductData] = []
        
        encoded_query = urllib.parse.quote_plus(query)
        # Ajio Search API discovered via network research
        api_url = f"https://www.ajio.com/api/search?text={encoded_query}&gridColumns=3&advS=false"
        
        try:
            # Custom headers for Ajio API
            headers = {
                'Accept': 'application/json',
                'X-Requested-With': 'XMLHttpRequest',
                'Referer': f"https://www.ajio.com/search/?text={encoded_query}"
            }
            data = self.fetch_json(api_url, headers=headers)
            if not data or 'products' not in data:
                return results
                
            for p in data.get('products', []):
                title = p.get('name', '')
                code = p.get('code', '')
                
                # Construct URL
                url = f"https://www.ajio.com/p/{code}"
                if p.get('url'):
                    url = "https://www.ajio.com" + p['url']
                
                # Extract price
                price_data = p.get('price', {})
                price = price_data.get('value')
                
                # Image
                image = ""
                images = p.get('images', [])
                if images:
                    # Ajio image formats: product, superZoomPdp, etc.
                    for img in images:
                        if img.get('format') == 'product':
                            image = img.get('url')
                            break
                    if not image:
                        image = images[0].get('url')

                if image:
                    image = self._fix_image_quality(image)

                if title and url:
                    results.append(ProductData(
                        title=title,
                        price=float(price) if price else None,
                        image=image or "",
                        store=Platform.AJIO,
                        url=url,
                        currency='INR'
                    ))
                if len(results) >= 8:
                    break
        except Exception as e:
            logger.warning(f"Ajio API search failed: {e}")
            
        return results

    def extract_rich(self, url: str):
        """Extract rich, comprehensive product data. Delegates to the centralized rich extractor."""
        from extractors.rich_extractors import ajio_extract_rich
        return ajio_extract_rich(self, url)

"""Myntra product data extractor."""
import json
import logging
import re
from typing import Optional
from bs4 import BeautifulSoup
from models import ProductData, Platform
from extractors.base import BaseExtractor

logger = logging.getLogger(__name__)


class MyntraExtractor(BaseExtractor):
    """Extractor for Myntra product pages."""
    
    def extract(self, url: str) -> ProductData:
        """
        Extract product data from Myntra URL.
        Myntra stores data in window.__myx = { ... } script tag.
        """
        soup = self.fetch_page(url)
        if not soup:
            raise Exception("Failed to fetch page")
            
        try:
            # Fast path: __NEXT_DATA__ (if present)
            try:
                next_data = soup.find('script', {'id': '__NEXT_DATA__'})
                if next_data and next_data.string:
                    data = json.loads(next_data.string)
                    product = self._extract_from_next_state(data)
                    if product:
                        fast_title = product.get('title') or product.get('name') or ""
                        fast_price = product.get('price')
                        fast_image = product.get('image') or ""
                        # Only return immediately if we got a price or image; otherwise keep parsing
                        if fast_price is not None or fast_image:
                            return ProductData(
                                title=fast_title,
                                price=fast_price,
                                image=fast_image,
                                store=Platform.MYNTRA,
                                url=url,
                                currency='INR'
                            )
            except Exception:
                pass

            # Method 1: Look for JSON in script tags (Common in React apps)
            # Myntra usually puts state in a script tag
            product_data = None
            scripts = soup.find_all('script', string=re.compile(r'window\.__myx'))
            
            for script in scripts:
                if script.string and 'window.__myx' in script.string:
                    # Extract JSON string
                    content = script.string.strip()
                    match = re.search(r'window\.__myx\s*=\s*(\{.*?\});', content, re.DOTALL)
                    if match:
                        json_str = match.group(1)
                        try:
                            data = json.loads(json_str)
                            if 'pdpData' in data:
                                product_data = data['pdpData']
                                break
                        except json.JSONDecodeError:
                            continue
            
            # If JSON extraction failed, fall back to meta tags (less reliable but often present)
            if not product_data:
                return self._extract_from_meta(soup, url)

            # Extract details from JSON
            name = product_data.get('name', '')
            if not name:
                name = product_data.get('productDisplayName', '')

            # Price
            price = product_data.get('price', {}).get('discounted', 0)
            if not price:
                 price = product_data.get('price', {}).get('mrp', 0)
            if not price:
                 # extra fallback for alternative keys
                 price = product_data.get('discountedPrice') or product_data.get('sellingPrice') or product_data.get('mrp')

            # Image
            # Usually in 'media' -> 'albums' -> 'images'
            image_url = ""
            media = product_data.get('media', {})
            albums = media.get('albums', [])
            if albums and len(albums) > 0:
                images = albums[0].get('images', [])
                if images and len(images) > 0:
                    image_url = images[0].get('src', '')
            if not image_url:
                # Sometimes in 'images' list directly
                images = product_data.get('images', [])
                if images and len(images) > 0:
                    first = images[0]
                    if isinstance(first, dict):
                        image_url = first.get('src', '') or first.get('image', '') or first.get('url', '')
                    elif isinstance(first, str):
                        image_url = first

            if not name:
                # Last resort fallback
                return self._extract_from_meta(soup, url)

            return ProductData(
                title=name,
                price=float(price) if price else None,
                image=image_url,
                store=Platform.MYNTRA,
                url=url,
                currency='INR'
            )

        except Exception as e:
            logger.error(f"Myntra extraction error: {str(e)}")
            # Fallback to meta tags if JSON parsing blows up
            return self._extract_from_meta(soup, url)

    def _extract_from_next_state(self, data: dict) -> Optional[dict]:
        """Extract product fields from Next.js state if present."""
        try:
            page_props = data.get('props', {}).get('pageProps', {}) or data.get('pageProps', {})
            init_state = page_props.get('initialState', {}) if isinstance(page_props, dict) else {}
            product = (
                init_state.get('pdp', {}).get('product', {}) or
                init_state.get('product', {}) or
                page_props.get('product', {})
            )

            if not product:
                return None

            images = product.get('images', []) or product.get('media', {}).get('albums', [])
            image = ""
            if isinstance(images, list) and images:
                first = images[0]
                if isinstance(first, dict):
                    image = first.get('src') or first.get('image') or first.get('url', "")
                elif isinstance(first, str):
                    image = first

            price_val = None
            if isinstance(product.get('price'), dict):
                price_val = product.get('price', {}).get('discounted') or product.get('price', {}).get('mrp')
            else:
                price_val = product.get('price')

            return {
                'name': product.get('name'),
                'title': product.get('productDisplayName') or product.get('title'),
                'price': float(price_val) if price_val else None,
                'image': image
            }
        except Exception:
            return None

    def search(self, query: str) -> list[ProductData]:
        """Search Myntra for products."""
        import urllib.parse
        results: list[ProductData] = []

        encoded_query = urllib.parse.quote_plus(query)
        search_url = f"https://www.myntra.com/shop/search?query={encoded_query}"

        soup = self.fetch_page(search_url)
        if not soup:
            return results

        # Strategy 1: HTML cards
        cards = soup.find_all('li', {'class': 'product-base'})
        if not cards:
            cards = soup.find_all('div', {'class': 'product-base'})

        for card in cards[:8]:
            try:
                brand = card.find('h3', {'class': 'product-brand'})
                name = card.find('h4', {'class': 'product-product'})
                title = " ".join([self.clean_text(brand.get_text()) if brand else "", self.clean_text(name.get_text()) if name else ""]).strip()

                link = card.find('a', href=True)
                url = f"https://www.myntra.com{link['href']}" if link else ""

                img = card.find('img')
                image = ""
                if img:
                    image = img.get('src') or img.get('data-src') or ""
                if image.startswith("//"):
                    image = "https:" + image

                price_text = ""
                price_span = card.find('span', {'class': 'product-discountedPrice'}) or card.find('span', {'class': 'product-price'})
                if price_span:
                    price_text = price_span.get_text()
                price = self.parse_price(price_text)

                if title and url:
                    results.append(ProductData(
                        title=title,
                        price=price,
                        image=image,
                        store=Platform.MYNTRA,
                        url=url,
                        currency='INR'
                    ))
            except Exception:
                continue

        return results

    def _extract_from_meta(self, soup: BeautifulSoup, url: str) -> ProductData:
        """Fallback extraction using standard meta tags."""
        
        # Title
        title = ""
        og_title = soup.find("meta", property="og:title")
        if og_title:
            title = og_title.get("content", "")
        
        if not title:
            title_tag = soup.find("title")
            if title_tag:
                title = title_tag.text.strip()

        # Price (try JSON-LD and meta)
        price = None
        try:
            json_ld_tags = soup.find_all("script", type="application/ld+json")
            for tag in json_ld_tags:
                if not tag.string:
                    continue
                data = json.loads(tag.string)
                if isinstance(data, list):
                    for item in data:
                        if isinstance(item, dict) and item.get("@type") == "Product":
                            offers = item.get("offers", {})
                            if isinstance(offers, dict) and offers.get("price"):
                                price = float(offers.get("price"))
                                break
                elif isinstance(data, dict) and data.get("@type") == "Product":
                    offers = data.get("offers", {})
                    if isinstance(offers, dict) and offers.get("price"):
                        price = float(offers.get("price"))
                if price is not None:
                    break
        except Exception:
            price = None

        if price is None:
            price_meta = soup.find("meta", attrs={"property": "product:price:amount"}) or \
                         soup.find("meta", attrs={"property": "og:price:amount"}) or \
                         soup.find("meta", attrs={"name": "og:price:amount"}) or \
                         soup.find("meta", attrs={"itemprop": "price"})
            if price_meta and price_meta.get("content"):
                try:
                    price = float(price_meta.get("content").replace(",", ""))
                except Exception:
                    price = None
        
        # Image
        image = ""
        og_image = soup.find("meta", property="og:image")
        if og_image:
            image = og_image.get("content", "")

        return ProductData(
            title=title or "Myntra Product",
            price=price, # Returning None if we can't find it is better than guessing
            image=image,
            store=Platform.MYNTRA,
            url=url,
            currency='INR'
        )

    def extract_rich(self, url: str):
        """Extract rich, comprehensive product data. Delegates to the centralized rich extractor."""
        from extractors.rich_extractors import myntra_extract_rich
        return myntra_extract_rich(self, url)

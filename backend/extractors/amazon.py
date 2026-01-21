"""Amazon extractor with multiple extraction strategies."""
import json
import re
from typing import Optional, Dict, Any
from .base import BaseExtractor
from models import ProductData, Platform
import logging

logger = logging.getLogger(__name__)


class AmazonExtractor(BaseExtractor):
    """Extract product data from Amazon using multiple strategies."""
    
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
            raise Exception("Failed to fetch Amazon product page")
        
        # Try all strategies for each field
        title = self._extract_title_multi_strategy(soup)
        image = self._extract_image_multi_strategy(soup)
        price = self._extract_price_multi_strategy(soup)
        
        # Validate extracted data (relaxed validation)
        if not title or len(title) < 5:
            raise Exception("Could not extract product title")
        
        # Only block if it's clearly a bot detection page
        title_lower = title.lower().strip()
        if title_lower in ['robot check', 'sorry!', 'amazon.in']:
            raise Exception("Amazon blocked the request - try a different product URL")
        
        if not image:
            raise Exception("Could not extract product image")
        
        logger.info(f"Extracted - Title: {title[:50]}..., Price: {price}, Image: {image[:50]}...")
        
        return ProductData(
            title=title,
            image=image,
            price=price,
            currency="INR",
            store=Platform.AMAZON,
            url=url
        )
    
    def _extract_title_multi_strategy(self, soup) -> Optional[str]:
        """Try multiple strategies to extract title."""
        strategies = [
            self._title_from_meta,
            self._title_from_jsonld,
            self._title_from_page_title,
            self._title_from_html_elements,
            self._title_from_scripts,
        ]
        
        for strategy in strategies:
            try:
                title = strategy(soup)
                if title and len(title) > 5:
                    logger.info(f"Title found using: {strategy.__name__}")
                    return title
            except Exception as e:
                logger.debug(f"{strategy.__name__} failed: {e}")
                continue
        
        return None
    
    def _extract_image_multi_strategy(self, soup) -> Optional[str]:
        """Try multiple strategies to extract image."""
        strategies = [
            self._image_from_meta,
            self._image_from_jsonld,
            self._image_from_html_elements,
            self._image_from_scripts,
        ]
        
        for strategy in strategies:
            try:
                image = strategy(soup)
                if image and 'http' in image:
                    logger.info(f"Image found using: {strategy.__name__}")
                    return image
            except Exception as e:
                logger.debug(f"{strategy.__name__} failed: {e}")
                continue
        
        return None
    
    def _extract_price_multi_strategy(self, soup) -> Optional[float]:
        """Try multiple strategies to extract price."""
        strategies = [
            self._price_from_meta,
            self._price_from_jsonld,
            self._price_from_html_elements,
            self._price_from_scripts,
            self._price_from_regex,
        ]
        
        for strategy in strategies:
            try:
                price = strategy(soup)
                if price and price > 100:  # Sanity check
                    logger.info(f"Price found using: {strategy.__name__}: ₹{price}")
                    return price
            except Exception as e:
                logger.debug(f"{strategy.__name__} failed: {e}")
                continue
        
        return None
    
    # ========== TITLE STRATEGIES ==========
    
    def _title_from_meta(self, soup) -> Optional[str]:
        """Strategy 1: Extract from meta tags."""
        for prop in ['og:title', 'twitter:title']:
            meta = soup.find('meta', {'property': prop}) or soup.find('meta', {'name': prop})
            if meta and meta.get('content'):
                return self.clean_text(meta['content'])
        return None
    
    def _title_from_jsonld(self, soup) -> Optional[str]:
        """Strategy 2: Extract from JSON-LD."""
        data = self._parse_jsonld(soup)
        if data and 'name' in data:
            return self.clean_text(data['name'])
        return None
    
    def _title_from_page_title(self, soup) -> Optional[str]:
        """Strategy 3: Parse from page title."""
        title_tag = soup.find('title')
        if title_tag:
            text = self.clean_text(title_tag.get_text())
            # Remove "Amazon.in:" prefix and " : Amazon.in" suffix
            text = re.sub(r'^Amazon\.in:\s*', '', text)
            text = re.sub(r'\s*:\s*Amazon\.in.*$', '', text, flags=re.IGNORECASE)
            if len(text) > 5:
                return text
        return None
    
    def _title_from_html_elements(self, soup) -> Optional[str]:
        """Strategy 4: Extract from HTML elements."""
        selectors = [
            ('span', {'id': 'productTitle'}),
            ('h1', {'id': 'title'}),
            ('h1', {'class': 'a-size-large'}),
            ('span', {'class': 'product-title-word-break'}),
            ('h1', {'class': 'a-size-large a-spacing-none'}),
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
        """Strategy 5: Parse from script tags."""
        scripts = soup.find_all('script', {'type': 'application/ld+json'})
        for script in scripts:
            try:
                data = json.loads(script.string)
                if isinstance(data, dict) and 'name' in data:
                    return self.clean_text(data['name'])
            except:
                continue
        return None
    
    # ========== IMAGE STRATEGIES ==========
    
    def _image_from_meta(self, soup) -> Optional[str]:
        """Strategy 1: Extract from meta tags."""
        for prop in ['og:image', 'twitter:image']:
            meta = soup.find('meta', {'property': prop}) or soup.find('meta', {'name': prop})
            if meta and meta.get('content'):
                return meta['content']
        return None
    
    def _image_from_jsonld(self, soup) -> Optional[str]:
        """Strategy 2: Extract from JSON-LD."""
        data = self._parse_jsonld(soup)
        if data and 'image' in data:
            img = data['image']
            if isinstance(img, str):
                return img
            elif isinstance(img, list) and len(img) > 0:
                return img[0]
        return None
    
    def _image_from_html_elements(self, soup) -> Optional[str]:
        """Strategy 3: Extract from HTML img elements."""
        # Try main image
        img = soup.find('img', {'id': 'landingImage'})
        if img:
            src = img.get('data-old-hires') or img.get('src')
            if src:
                return src
        
        # Try dynamic image
        img = soup.find('img', {'class': 'a-dynamic-image'})
        if img:
            src = img.get('data-old-hires') or img.get('src')
            if src:
                return src
        
        # Try image block
        img_block = soup.find('div', {'id': 'imgTagWrapperId'})
        if img_block:
            img = img_block.find('img')
            if img:
                src = img.get('data-old-hires') or img.get('src')
                if src:
                    return src
        
        # Try main image container
        img_block = soup.find('div', {'id': 'imageBlock'})
        if img_block:
            img = img_block.find('img')
            if img:
                src = img.get('data-old-hires') or img.get('src')
                if src:
                    return src
        
        # Try any img with product in alt
        for img in soup.find_all('img'):
            alt = img.get('alt', '').lower()
            if 'product' in alt or len(alt) > 20:
                src = img.get('data-old-hires') or img.get('src')
                if src and 'http' in src and 'amazon' in src:
                    return src
        
        # Try any large image (likely product image)
        for img in soup.find_all('img'):
            src = img.get('data-old-hires') or img.get('src')
            if src and 'http' in src:
                # Check if it's a large image (product images are usually large)
                if any(size in src for size in ['_SL1500_', '_SL1000_', 'images-amazon']):
                    return src
        
        # Last resort: first valid Amazon image
        for img in soup.find_all('img'):
            src = img.get('data-old-hires') or img.get('src')
            if src and 'http' in src and 'amazon' in src and not any(x in src for x in ['sprite', 'icon', 'logo']):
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
                    # Filter for product images (usually contain 'images' or 'media')
                    for match in matches:
                        if 'images' in match or 'media' in match:
                            return match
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
        """Strategy 2: Extract from JSON-LD."""
        data = self._parse_jsonld(soup)
        if data and 'offers' in data:
            offers = data['offers']
            if isinstance(offers, dict) and 'price' in offers:
                return self._parse_price_value(offers['price'])
            elif isinstance(offers, list) and len(offers) > 0:
                return self._parse_price_value(offers[0].get('price'))
        return None
    
    def _price_from_html_elements(self, soup) -> Optional[float]:
        """Strategy 3: Extract from HTML elements."""
        selectors = [
            ('span', {'class': 'a-price-whole'}),
            ('span', {'id': 'priceblock_ourprice'}),
            ('span', {'id': 'priceblock_dealprice'}),
            ('span', {'id': 'priceblock_saleprice'}),
            ('span', {'class': 'a-price a-text-price'}),
            ('span', {'class': 'apexPriceToPay'}),
        ]
        
        for tag, attrs in selectors:
            elem = soup.find(tag, attrs)
            if elem:
                price = self.parse_price(elem.get_text())
                if price:
                    return price
        
        # Try a-price class
        price_elem = soup.find('span', {'class': 'a-price'})
        if price_elem:
            price_text = price_elem.get_text()
            price = self.parse_price(price_text)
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
    
    def _parse_jsonld(self, soup) -> Optional[Dict[str, Any]]:
        """Parse JSON-LD structured data."""
        scripts = soup.find_all('script', {'type': 'application/ld+json'})
        for script in scripts:
            try:
                data = json.loads(script.string)
                if isinstance(data, list):
                    for item in data:
                        if item.get('@type') in ['Product', 'ItemPage']:
                            return item
                elif isinstance(data, dict):
                    if data.get('@type') in ['Product', 'ItemPage']:
                        return data
            except:
                continue
        return None
    
    def _parse_price_value(self, value) -> Optional[float]:
        """Parse price from string or number."""
        if isinstance(value, (int, float)):
            return float(value)
        if isinstance(value, str):
            return self.parse_price(value)
        return None

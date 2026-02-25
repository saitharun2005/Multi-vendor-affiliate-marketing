"""
Amazon product data extractor (platform-specific).

Single source for Amazon.in extraction. Uses Amazon-specific selectors:
title (productTitle, #title), image (landingImage, data-old-hires), price
(apexPriceToPay, corePriceDisplay), feature-bullets, productDetails, ASIN,
ratings, EMI, seller/fulfilled-by.
"""
import json
import re
from typing import Optional, Dict, Any
from .base import BaseExtractor
from models import ProductData, Platform
import logging

logger = logging.getLogger(__name__)


class AmazonExtractor(BaseExtractor):
    """Dedicated extractor for Amazon product pages (Amazon-specific components only)."""

    GENERIC_TITLE_PHRASES = [
        'best price',
        'lowest price',
        'buy online',
        'shop online',
        'online shopping',
        'free delivery',
        'cash on delivery',
        'price in india',
        'amazon.in'
    ]

    def normalize_title(self, title: str) -> str:
        """Normalize Amazon titles by removing marketing prefixes/suffixes."""
        return self._clean_amazon_title(title)
    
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
        """Try multiple strategies to extract title with early exit."""
        # Strategy 1: Meta tags (fastest)
        title = self._title_from_meta(soup)
        if title:
            return title
        
        # Strategy 2: JSON-LD (cached, reliable)
        title = self._title_from_jsonld(soup)
        if title:
            return title
        
        # Strategy 3: Page title
        title = self._title_from_page_title(soup)
        if title:
            return title
        
        # Strategy 4: HTML elements
        title = self._title_from_html_elements(soup)
        if title:
            return title
        
        # Strategy 5: Scripts (slowest, last resort)
        title = self._title_from_scripts(soup)
        if title:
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
        # Strategy 1: HTML elements (most reliable for Amazon)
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
        for prop in ['og:title', 'twitter:title']:
            meta = soup.find('meta', {'property': prop}) or soup.find('meta', {'name': prop})
            if meta and meta.get('content'):
                return self._normalize_title_candidate(meta['content'])
        return None
    
    def _title_from_jsonld(self, soup) -> Optional[str]:
        """Strategy 2: Extract from JSON-LD (cached)."""
        data = self._get_product_jsonld(soup)
        if data and 'name' in data:
            return self._normalize_title_candidate(data['name'])
        return None
    
    def _title_from_page_title(self, soup) -> Optional[str]:
        """Strategy 3: Parse from page title."""
        title_tag = soup.find('title')
        if title_tag:
            text = self.clean_text(title_tag.get_text())
            return self._normalize_title_candidate(text)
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
                return self._normalize_title_candidate(elem.get_text())
        
        # Try any h1
        h1 = soup.find('h1')
        if h1:
            return self._normalize_title_candidate(h1.get_text())
        
        return None
    
    def _title_from_scripts(self, soup) -> Optional[str]:
        """Strategy 5: Parse from script tags (uses cached JSON-LD)."""
        # Use cached JSON-LD parsing from base class
        all_jsonld = self._parse_all_jsonld(soup)
        for data in all_jsonld:
            if isinstance(data, dict) and 'name' in data:
                return self._normalize_title_candidate(data['name'])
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
        """Strategy 2: Extract from JSON-LD (cached)."""
        data = self._get_product_jsonld(soup)
        if data and 'offers' in data:
            offers = data['offers']
            if isinstance(offers, dict) and 'price' in offers:
                return self._parse_price_value(offers['price'])
            elif isinstance(offers, list) and len(offers) > 0:
                return self._parse_price_value(offers[0].get('price'))
        return None
    
    def _price_from_html_elements(self, soup) -> Optional[float]:
        """Strategy 3: Extract from HTML elements."""
        
        # Helper to check if element is a valid price (not strikethrough/MRP)
        def is_valid_price_elem(elem):
            # Check parent for strikethrough
            parent = elem.parent
            if parent:
                parent_classes = parent.get('class', [])
                # 'a-text-strike' indicates MRP/Original price
                if 'a-text-strike' in parent_classes:
                    return False
                # Check for "You Save" context
                if 'savings' in str(parent).lower():
                    return False
            return True

        # 1. Look inside specific price containers first (Most reliable for Deal Price)
        containers = [
            'corePriceDisplay_desktop_feature_div',
            'apex_desktop',
            'corePrice_feature_div',
            'unifiedPrice_feature_div',
        ]
        
        for container_id in containers:
            container = soup.find('div', {'id': container_id})
            if container:
                # Look for priceToPay class first (Best for deal price)
                price_pay = container.find('span', {'class': 'apexPriceToPay'})
                if price_pay:
                     price = self.parse_price(price_pay.get_text())
                     if price: return price

                # Look for a-price-whole but filter out strikethroughs
                price_elems = container.find_all('span', {'class': 'a-price-whole'})
                for p_elem in price_elems:
                    if is_valid_price_elem(p_elem):
                        price = self.parse_price(p_elem.get_text())
                        if price:
                            logger.info(f"Price found in container {container_id}")
                            return price
        
        # 2. Fallback specific selectors
        selectors = [
            ('span', {'class': 'apexPriceToPay'}),
            ('span', {'id': 'priceblock_dealprice'}),
            ('span', {'id': 'priceblock_ourprice'}),
            ('span', {'id': 'priceblock_saleprice'}),
        ]
        
        for tag, attrs in selectors:
            elem = soup.find(tag, attrs)
            if elem and is_valid_price_elem(elem):
                price = self.parse_price(elem.get_text())
                if price:
                    return price
        
        # Try generic a-price-whole but ensure not struck
        all_prices = soup.find_all('span', {'class': 'a-price-whole'})
        for p_elem in all_prices:
             if is_valid_price_elem(p_elem):
                 price = self.parse_price(p_elem.get_text())
                 if price: return price
        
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

    # ========== TITLE HELPERS ==========

    def _clean_amazon_title(self, text: Optional[str]) -> str:
        """Clean common Amazon marketing prefixes/suffixes."""
        if not text:
            return ""
        cleaned = self.clean_text(text)
        # Remove leading "Amazon.in:" or similar
        cleaned = re.sub(r'^Amazon\.in\s*[:\-]\s*', '', cleaned, flags=re.IGNORECASE)
        # Remove trailing "Amazon.in" segments
        cleaned = re.sub(r'\s*[\-\|:]\s*Amazon\.in.*$', '', cleaned, flags=re.IGNORECASE)
        # Strip common "Buy/Shop" prefixes
        cleaned = re.sub(r'^(Buy|Shop)\s+', '', cleaned, flags=re.IGNORECASE)
        return cleaned.strip()

    def _is_generic_title(self, text: str) -> bool:
        lower = text.lower().strip()
        if lower in ['amazon.in', 'amazon', 'buy', 'buy now', 'shop', 'shop now']:
            return True
        if any(phrase in lower for phrase in self.GENERIC_TITLE_PHRASES):
            return True
        if lower.startswith('buy ') and len(lower.split()) <= 2:
            return True
        return False

    def _normalize_title_candidate(self, title: Optional[str]) -> Optional[str]:
        if not title:
            return None
        cleaned = self._clean_amazon_title(title)
        if not cleaned or len(cleaned) < 5:
            return None
        if self._is_generic_title(cleaned):
            return None
        return cleaned
    
    # ========== HELPER METHODS ==========
    
    # Removed - now using base class _get_product_jsonld() method
    
    def search(self, query: str) -> list[ProductData]:
        """Search Amazon for products."""
        import urllib.parse
        encoded_query = urllib.parse.quote_plus(query)
        search_url = f"https://www.amazon.in/s?k={encoded_query}"
        
        soup = self.fetch_page(search_url)
        if not soup:
            return []
            
        results = []
        # Amazon search results selectors
        # Try finding all result items
        items = soup.find_all('div', {'data-component-type': 's-search-result'})
        if not items:
            items = soup.find_all('div', {'class': 's-result-item'})
        if not items:
            # Fallback: Find anything with a data-asin attribute (most reliable)
            items = [d for d in soup.find_all('div') if d.has_attr('data-asin') and d['data-asin']]
        
        for item in items: # Check all, filter invalid later
            if len(results) >= 5: break
            try:
                # Title - prioritize span with a-text-normal class
                title_elem = item.find('span', {'class': 'a-text-normal'})
                if not title_elem:
                    # Fallback to h2 but be careful
                    title_elem = item.find('h2')
                
                if not title_elem: continue
                title = self.clean_text(title_elem.get_text())
                if not title: continue
                
                # If title is suspiciously short and matches query (approx), it might be a category header or ad
                if len(title) < 5:
                    continue
                
                # URL
                link_elem = item.find('a', {'class': 'a-link-normal'}) or item.find('a')
                if not link_elem: continue
                href = link_elem.get('href')
                if not href or '/sspa/' in href: continue # Skip sponsored
                url = "https://www.amazon.in" + href
                
                # Image
                img_elem = item.find('img', {'class': 's-image'})
                image = img_elem.get('src') if img_elem else ""
                
                # Price
                price = 0.0
                price_elem = item.find('span', {'class': 'a-price-whole'})
                if price_elem:
                    price = self.parse_price(price_elem.get_text())
                
                if price == 0 or price is None:
                    # Try finding price in plain text
                    price_text = item.get_text()
                    match = re.search(r'₹([\d,]+)', price_text)
                    if match:
                         price = self.parse_price(match.group(1))

                if title and url and price and price > 0:
                    results.append(ProductData(
                        title=title,
                        image=image,
                        price=price,
                        currency="INR",
                        store=Platform.AMAZON,
                        url=url
                    ))
            except Exception as e:
                logger.error(f"Error parsing specific Amazon search result: {e}")
                continue
                
        return results

    def _parse_price_value(self, value) -> Optional[float]:
        """Parse price from string or number."""
        if isinstance(value, (int, float)):
            return float(value)
        if isinstance(value, str):
            return self.parse_price(value)
        return None

    def extract_rich(self, url: str):
        """Extract rich, comprehensive product data. Delegates to the centralized rich extractor."""
        from extractors.rich_extractors import amazon_extract_rich
        return amazon_extract_rich(self, url)

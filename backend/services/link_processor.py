"""
Smart Link Processing Service

This service handles:
1. Enhanced URL normalization
2. Product identifier extraction
3. Multi-URL product matching
4. Canonical URL generation
"""

from typing import Optional, Dict, List
from urllib.parse import urlparse, parse_qs, urlencode, urlunparse
import re

from services.product_fingerprint import ProductFingerprint
from url_classifier import classify_url
from models import Platform


class LinkProcessor:
    """Service for smart link processing and normalization."""
    
    @staticmethod
    def process_url(url: str, platform: str) -> Dict:
        """
        Process a product URL and extract all relevant information.
        
        Args:
            url: Raw product URL
            platform: Platform name
            
        Returns:
            Dictionary with processed URL data
        """
        # Normalize URL
        canonical_url = ProductFingerprint.normalize_url(url)
        
        # Extract product identifier
        product_id = ProductFingerprint.extract_product_id(url, platform)
        
        # Generate clean URL (platform-specific)
        clean_url = LinkProcessor.generate_clean_url(url, platform, product_id)
        
        return {
            'original_url': url,
            'canonical_url': canonical_url,
            'clean_url': clean_url,
            'product_identifier': product_id,
            'platform': platform
        }
    
    @staticmethod
    def generate_clean_url(url: str, platform: str, product_id: Optional[str] = None) -> str:
        """
        Generate the cleanest possible URL for a product.
        
        Args:
            url: Original URL
            platform: Platform name
            product_id: Extracted product ID
            
        Returns:
            Clean, minimal URL
        """
        parsed = urlparse(url)
        
        if platform == 'amazon' and product_id:
            # Amazon: Use /dp/{ASIN} format
            return f"https://www.amazon.in/dp/{product_id}"
        
        elif platform == 'flipkart' and product_id:
            # Flipkart: Keep the product path
            # Extract product slug from path
            path_match = re.search(r'/([^/]+)/p/itm' + product_id, url)
            if path_match:
                slug = path_match.group(1)
                return f"https://www.flipkart.com/{slug}/p/itm{product_id}"
            return ProductFingerprint.normalize_url(url)
        
        elif platform == 'myntra' and product_id:
            # Myntra: Use /{product_id}/buy format
            return f"https://www.myntra.com/{product_id}/buy"
        
        elif platform == 'ajio' and product_id:
            # Ajio: Keep path structure
            return ProductFingerprint.normalize_url(url)
        
        elif platform == 'meesho':
            # Meesho: Keep slug structure
            return ProductFingerprint.normalize_url(url)
        
        elif platform == 'jiomart' and product_id:
            # JioMart: Keep path structure
            return ProductFingerprint.normalize_url(url)
        
        # Fallback: return canonical URL
        return ProductFingerprint.normalize_url(url)
    
    @staticmethod
    def are_same_product_urls(url1: str, url2: str, platform1: str, platform2: str) -> bool:
        """
        Check if two URLs point to the same product.
        
        Args:
            url1: First URL
            url2: Second URL
            platform1: First platform
            platform2: Second platform
            
        Returns:
            True if URLs point to same product
        """
        # If different platforms, they can't be the same URL (but could be same product)
        if platform1 != platform2:
            return False
        
        # Extract product IDs
        id1 = ProductFingerprint.extract_product_id(url1, platform1)
        id2 = ProductFingerprint.extract_product_id(url2, platform2)
        
        # If both have IDs and they match, same product
        if id1 and id2 and id1 == id2:
            return True
        
        # Compare canonical URLs
        canonical1 = ProductFingerprint.normalize_url(url1)
        canonical2 = ProductFingerprint.normalize_url(url2)
        
        return canonical1 == canonical2
    
    @staticmethod
    def extract_affiliate_params(url: str) -> Dict[str, str]:
        """
        Extract existing affiliate parameters from URL.
        
        Args:
            url: Product URL
            
        Returns:
            Dictionary of affiliate parameters
        """
        parsed = urlparse(url)
        params = parse_qs(parsed.query)
        
        affiliate_params = {}
        
        # Amazon affiliate params
        if 'tag' in params:
            affiliate_params['amazon_tag'] = params['tag'][0]
        
        # Flipkart affiliate params
        if 'affid' in params:
            affiliate_params['flipkart_affid'] = params['affid'][0]
        
        # Generic affiliate params
        for key in ['ref', 'referrer', 'source', 'campaign']:
            if key in params:
                affiliate_params[key] = params[key][0]
        
        return affiliate_params
    
    @staticmethod
    def add_affiliate_params(url: str, platform: str, affiliate_id: str) -> str:
        """
        Add affiliate parameters to URL.
        
        Args:
            url: Clean product URL
            platform: Platform name
            affiliate_id: Affiliate ID/tag
            
        Returns:
            URL with affiliate parameters
        """
        parsed = urlparse(url)
        params = parse_qs(parsed.query)
        
        if platform == 'amazon':
            params['tag'] = [affiliate_id]
        elif platform == 'flipkart':
            params['affid'] = [affiliate_id]
        elif platform == 'myntra':
            params['utm_source'] = [affiliate_id]
        # Add more platforms as needed
        
        # Rebuild query string
        new_query = urlencode(params, doseq=True)
        
        # Rebuild URL
        new_parsed = parsed._replace(query=new_query)
        return urlunparse(new_parsed)
    
    @staticmethod
    def validate_url(url: str) -> bool:
        """
        Validate if URL is a proper product URL.
        
        Args:
            url: URL to validate
            
        Returns:
            True if valid product URL
        """
        try:
            parsed = urlparse(url)
            
            # Must have scheme and netloc
            if not parsed.scheme or not parsed.netloc:
                return False
            
            # Must be http or https
            if parsed.scheme not in ['http', 'https']:
                return False
            
            # Must have a path
            if not parsed.path or parsed.path == '/':
                return False
            
            return True
        except Exception:
            return False
    
    @staticmethod
    def detect_platform_from_url(url: str) -> Optional[str]:
        """
        Detect e-commerce platform from URL.
        
        Args:
            url: Product URL
            
        Returns:
            Platform name or None
        """
        platform = classify_url(url)
        if platform == Platform.UNKNOWN:
            return None
        return platform.value
    
    @staticmethod
    def is_mobile_url(url: str) -> bool:
        """
        Check if URL is a mobile version.
        
        Args:
            url: Product URL
            
        Returns:
            True if mobile URL
        """
        mobile_indicators = ['m.', 'mobile.', '/m/', 'amp.']
        url_lower = url.lower()
        
        return any(indicator in url_lower for indicator in mobile_indicators)
    
    @staticmethod
    def convert_to_desktop_url(url: str) -> str:
        """
        Convert mobile URL to desktop version.
        
        Args:
            url: Mobile URL
            
        Returns:
            Desktop URL
        """
        # Replace mobile subdomain
        url = url.replace('m.amazon', 'www.amazon')
        url = url.replace('m.flipkart', 'www.flipkart')
        url = url.replace('m.myntra', 'www.myntra')
        
        # Remove /m/ path
        url = url.replace('/m/', '/')
        
        # Remove amp
        url = url.replace('amp.', '')
        
        return url

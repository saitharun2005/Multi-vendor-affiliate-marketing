"""
Product Fingerprinting Service

This service handles:
1. Product deduplication through fingerprinting
2. Product identifier extraction from URLs
3. Fuzzy matching for duplicate detection
4. Product merging logic
"""

import hashlib
import re
from typing import Optional, List, Dict, Tuple
from difflib import SequenceMatcher
from urllib.parse import urlparse, parse_qs


class ProductFingerprint:
    """Service for product deduplication and fingerprinting."""
    
    # Platform-specific product ID patterns
    PLATFORM_PATTERNS = {
        'amazon': {
            'patterns': [
                r'/dp/([A-Z0-9]{10})',
                r'/gp/product/([A-Z0-9]{10})',
                r'ASIN=([A-Z0-9]{10})',
            ],
            'id_name': 'ASIN'
        },
        'flipkart': {
            'patterns': [
                r'/p/itm([a-z0-9]+)',
                r'pid=([A-Z0-9]+)',
            ],
            'id_name': 'FSN'
        },
        'myntra': {
            'patterns': [
                r'/(\d+)/buy',
                r'productId=(\d+)',
            ],
            'id_name': 'product_id'
        },
        'ajio': {
            'patterns': [
                r'/p/(\d+)',
            ],
            'id_name': 'product_id'
        },
        'meesho': {
            'patterns': [
                r'/([a-z0-9-]+)/p/([a-z0-9]+)',
            ],
            'id_name': 'slug'
        },
        'jiomart': {
            'patterns': [
                r'/p/[^/]+/(\d+)',
            ],
            'id_name': 'product_id'
        },
        'croma': {
            'patterns': [
                r'/p/(\d+)',
                r'/product/(\d+)',
            ],
            'id_name': 'product_id'
        },
        'reliancedigital': {
            'patterns': [
                r'/p/(\d+)',
            ],
            'id_name': 'product_id'
        },
        'tatacliq': {
            'patterns': [
                r'/p-([a-zA-Z0-9]+)',
            ],
            'id_name': 'product_id'
        },
        'nykaa': {
            'patterns': [
                r'/p/(\d+)',
                r'/(\d+)\.html',
            ],
            'id_name': 'product_id'
        }
    }
    
    @staticmethod
    def normalize_title(title: str) -> str:
        """
        Normalize product title for matching.
        
        Args:
            title: Raw product title
            
        Returns:
            Normalized title (lowercase, alphanumeric only)
        """
        # Convert to lowercase
        normalized = title.lower()
        
        # Remove special characters, keep only alphanumeric and spaces
        normalized = re.sub(r'[^a-z0-9\s]', '', normalized)
        
        # Remove extra whitespace
        normalized = ' '.join(normalized.split())
        
        # Remove common filler words
        filler_words = ['the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for']
        words = normalized.split()
        normalized = ' '.join([w for w in words if w not in filler_words])
        
        return normalized
    
    @staticmethod
    def generate_fingerprint(title: str, image_url: Optional[str] = None) -> str:
        """
        Generate unique fingerprint for product.
        
        Args:
            title: Product title
            image_url: Optional product image URL
            
        Returns:
            MD5 hash fingerprint
        """
        normalized_title = ProductFingerprint.normalize_title(title)
        
        # Use title as primary fingerprint
        fingerprint_base = normalized_title
        
        # Optionally include image hash if available
        # (Currently not used to avoid false negatives from different image URLs)
        
        return hashlib.md5(fingerprint_base.encode()).hexdigest()
    
    @staticmethod
    def extract_product_id(url: str, platform: str) -> Optional[str]:
        """
        Extract platform-specific product identifier from URL.
        
        Args:
            url: Product URL
            platform: Platform name (amazon, flipkart, etc.)
            
        Returns:
            Product identifier or None if not found
        """
        if platform not in ProductFingerprint.PLATFORM_PATTERNS:
            return None
        
        patterns = ProductFingerprint.PLATFORM_PATTERNS[platform]['patterns']
        
        for pattern in patterns:
            match = re.search(pattern, url, re.IGNORECASE)
            if match:
                # Return the first captured group
                return match.group(1) if match.lastindex >= 1 else match.group(0)
        
        return None
    
    @staticmethod
    def normalize_url(url: str) -> str:
        """
        Normalize URL by removing tracking parameters.
        
        Args:
            url: Raw URL
            
        Returns:
            Canonical URL without tracking params
        """
        parsed = urlparse(url)
        
        # Remove common tracking parameters
        tracking_params = [
            'ref', 'ref_', 'tag', 'utm_source', 'utm_medium', 'utm_campaign',
            'utm_term', 'utm_content', 'fbclid', 'gclid', 'mc_cid', 'mc_eid',
            '_encoding', 'psc', 'qid', 'sr', 'keywords', 'th', 'psc'
        ]
        
        # Parse query parameters
        query_params = parse_qs(parsed.query)
        
        # Filter out tracking parameters
        clean_params = {k: v for k, v in query_params.items() 
                       if not any(k.lower().startswith(tp) for tp in tracking_params)}
        
        # Rebuild query string
        clean_query = '&'.join([f"{k}={v[0]}" for k, v in clean_params.items()])
        
        # Rebuild URL
        canonical_url = f"{parsed.scheme}://{parsed.netloc}{parsed.path}"
        if clean_query:
            canonical_url += f"?{clean_query}"
        
        return canonical_url
    
    @staticmethod
    def calculate_similarity(title1: str, title2: str) -> float:
        """
        Calculate similarity score between two titles.
        
        Args:
            title1: First product title
            title2: Second product title
            
        Returns:
            Similarity score (0.0 to 1.0)
        """
        normalized1 = ProductFingerprint.normalize_title(title1)
        normalized2 = ProductFingerprint.normalize_title(title2)
        
        return SequenceMatcher(None, normalized1, normalized2).ratio()
    
    @staticmethod
    def is_duplicate(
        title1: str, 
        title2: str, 
        product_id1: Optional[str] = None,
        product_id2: Optional[str] = None,
        platform1: Optional[str] = None,
        platform2: Optional[str] = None,
        similarity_threshold: float = 0.85
    ) -> Tuple[bool, float, str]:
        """
        Determine if two products are duplicates.
        
        Args:
            title1: First product title
            title2: Second product title
            product_id1: First product platform ID
            product_id2: Second product platform ID
            platform1: First product platform
            platform2: Second product platform
            similarity_threshold: Minimum similarity score for duplicate (default 0.85)
            
        Returns:
            Tuple of (is_duplicate, similarity_score, reason)
        """
        # If same platform and same product ID, definitely duplicate
        if (product_id1 and product_id2 and 
            platform1 == platform2 and 
            product_id1 == product_id2):
            return (True, 1.0, "Same product ID on same platform")
        
        # Calculate title similarity
        similarity = ProductFingerprint.calculate_similarity(title1, title2)
        
        # High similarity suggests duplicate
        if similarity >= similarity_threshold:
            return (True, similarity, f"High title similarity ({similarity:.2%})")
        
        # Check if titles are very similar even with lower threshold for cross-platform
        if similarity >= 0.75 and platform1 != platform2:
            # Cross-platform products with good similarity
            return (True, similarity, f"Cross-platform match ({similarity:.2%})")
        
        return (False, similarity, f"Low similarity ({similarity:.2%})")
    
    @staticmethod
    def extract_brand(title: str) -> Optional[str]:
        """
        Attempt to extract brand name from title.
        
        Args:
            title: Product title
            
        Returns:
            Brand name or None
        """
        # Common brand patterns (first word, or word before product type)
        # This is a simple heuristic and may need improvement
        
        # List of common brands (can be expanded)
        known_brands = [
            'apple', 'samsung', 'oneplus', 'xiaomi', 'realme', 'oppo', 'vivo',
            'nike', 'adidas', 'puma', 'reebok', 'woodland',
            'boat', 'jbl', 'sony', 'bose',
            'hp', 'dell', 'lenovo', 'asus', 'acer',
            'lg', 'whirlpool', 'godrej', 'haier'
        ]
        
        words = title.lower().split()
        
        # Check if any known brand is in the title
        for brand in known_brands:
            if brand in words:
                return brand.title()
        
        # Fallback: return first word if it looks like a brand (capitalized)
        if words and words[0][0].isupper():
            return words[0]
        
        return None
    
    @staticmethod
    def extract_category(title: str, platform: str) -> Optional[str]:
        """
        Attempt to extract product category from title.
        
        Args:
            title: Product title
            platform: Platform name
            
        Returns:
            Category name or None
        """
        # Simple keyword-based categorization
        categories = {
            'electronics': ['phone', 'mobile', 'laptop', 'tablet', 'headphone', 'earphone', 'speaker', 'tv', 'camera'],
            'fashion': ['shirt', 'tshirt', 't-shirt', 'jeans', 'dress', 'saree', 'kurta', 'shoes', 'sandal', 'sneaker'],
            'home': ['furniture', 'bed', 'sofa', 'chair', 'table', 'mattress', 'curtain'],
            'appliances': ['refrigerator', 'fridge', 'washing machine', 'ac', 'microwave', 'oven'],
            'beauty': ['makeup', 'lipstick', 'perfume', 'cream', 'lotion', 'shampoo'],
            'sports': ['gym', 'fitness', 'yoga', 'cricket', 'football', 'badminton']
        }
        
        title_lower = title.lower()
        
        for category, keywords in categories.items():
            if any(keyword in title_lower for keyword in keywords):
                return category
        
        return 'other'


class ProductMerger:
    """Service for merging duplicate products."""
    
    @staticmethod
    def merge_products(
        primary_product: Dict,
        duplicate_product: Dict
    ) -> Dict:
        """
        Merge duplicate product into primary product.
        
        Args:
            primary_product: Primary product to keep
            duplicate_product: Duplicate product to merge
            
        Returns:
            Merged product data
        """
        # Keep primary product data
        merged = primary_product.copy()
        
        # Update fields if duplicate has better data
        if not merged.get('brand') and duplicate_product.get('brand'):
            merged['brand'] = duplicate_product['brand']
        
        if not merged.get('category') and duplicate_product.get('category'):
            merged['category'] = duplicate_product['category']
        
        # Use better quality image (longer URL often means higher resolution)
        if len(duplicate_product.get('primary_image', '')) > len(merged.get('primary_image', '')):
            merged['primary_image'] = duplicate_product['primary_image']
        
        # Use longer, more descriptive title
        if len(duplicate_product.get('title', '')) > len(merged.get('title', '')):
            merged['title'] = duplicate_product['title']
            merged['normalized_title'] = ProductFingerprint.normalize_title(duplicate_product['title'])
        
        return merged

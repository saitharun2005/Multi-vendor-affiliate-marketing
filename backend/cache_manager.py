"""Caching layer to prevent excessive scraping and blocking."""
import hashlib
from cachetools import TTLCache
from typing import Optional
from models import ProductData
from config import settings
import logging

logger = logging.getLogger(__name__)


class CacheManager:
    """Manages TTL-based caching for product data."""
    
    def __init__(self):
        """Initialize cache with TTL and max size from settings."""
        self.cache = TTLCache(
            maxsize=settings.cache_maxsize,
            ttl=settings.cache_ttl
        )
    
    @staticmethod
    def _generate_key(url: str) -> str:
        """
        Generate a cache key from URL using SHA256 hash.
        
        Args:
            url: Product URL
            
        Returns:
            Hexadecimal hash string
        """
        return hashlib.sha256(url.encode()).hexdigest()
    
    def get(self, url: str) -> Optional[ProductData]:
        """
        Retrieve cached product data for a URL.
        
        Args:
            url: Product URL
            
        Returns:
            ProductData if cached, None otherwise
        """
        key = self._generate_key(url)
        data = self.cache.get(key)
        
        if data:
            logger.info(f"Cache HIT for URL: {url[:50]}...")
        else:
            logger.info(f"Cache MISS for URL: {url[:50]}...")
        
        return data
    
    def set(self, url: str, data: ProductData) -> None:
        """
        Store product data in cache.
        
        Args:
            url: Product URL
            data: ProductData to cache
        """
        key = self._generate_key(url)
        self.cache[key] = data
        logger.info(f"Cached data for URL: {url[:50]}...")
    
    def clear(self) -> None:
        """Clear all cached data."""
        self.cache.clear()
        logger.info("Cache cleared")
    
    def get_stats(self) -> dict:
        """
        Get cache statistics.
        
        Returns:
            Dictionary with cache size and max size
        """
        return {
            "size": len(self.cache),
            "maxsize": self.cache.maxsize,
            "ttl": settings.cache_ttl
        }


# Global cache instance
cache_manager = CacheManager()

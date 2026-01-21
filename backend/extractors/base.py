"""Base extractor class for all platform-specific extractors."""
from abc import ABC, abstractmethod
import requests
from bs4 import BeautifulSoup
from models import ProductData, Platform
from config import settings
import logging
from typing import Optional

logger = logging.getLogger(__name__)


class BaseExtractor(ABC):
    """Abstract base class for product data extractors."""
    
    def __init__(self):
        """Initialize extractor with HTTP session."""
        self.session = requests.Session()
        self.session.headers.update({
            'User-Agent': settings.user_agent,
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
            'Accept-Language': 'en-US,en;q=0.5',
            'Accept-Encoding': 'gzip, deflate, br',
            'DNT': '1',
            'Connection': 'keep-alive',
            'Upgrade-Insecure-Requests': '1'
        })
    
    def fetch_page(self, url: str, timeout: int = 10) -> Optional[BeautifulSoup]:
        """
        Fetch and parse HTML page.
        
        Args:
            url: Product page URL
            timeout: Request timeout in seconds
            
        Returns:
            BeautifulSoup object or None if failed
        """
        try:
            logger.info(f"Fetching URL: {url}")
            response = self.session.get(url, timeout=timeout, allow_redirects=True)
            response.raise_for_status()
            
            return BeautifulSoup(response.content, 'lxml')
            
        except requests.RequestException as e:
            logger.error(f"Failed to fetch {url}: {str(e)}")
            return None
    
    @staticmethod
    def clean_text(text: Optional[str]) -> str:
        """
        Clean and normalize text content.
        
        Args:
            text: Raw text to clean
            
        Returns:
            Cleaned text string
        """
        if not text:
            return ""
        return " ".join(text.strip().split())
    
    @staticmethod
    def parse_price(price_text: str) -> Optional[float]:
        """
        Parse price from text, removing currency symbols and commas.
        
        Args:
            price_text: Raw price text (e.g., "₹12,999" or "12,999.00")
            
        Returns:
            Float price value or None if parsing fails
            
        Examples:
            >>> BaseExtractor.parse_price("₹12,999")
            12999.0
            
            >>> BaseExtractor.parse_price("1,23,456.78")
            123456.78
        """
        try:
            # Remove currency symbols, commas, and whitespace
            cleaned = price_text.replace('₹', '').replace(',', '').strip()
            return float(cleaned)
        except (ValueError, AttributeError):
            return None
    
    @abstractmethod
    def extract(self, url: str) -> ProductData:
        """
        Extract product data from URL.
        
        Args:
            url: Product page URL
            
        Returns:
            ProductData object with extracted information
            
        Raises:
            Exception: If extraction fails
        """
        pass

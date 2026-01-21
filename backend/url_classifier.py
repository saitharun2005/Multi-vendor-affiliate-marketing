"""URL classification logic to detect e-commerce platform."""
from urllib.parse import urlparse
from models import Platform


def classify_url(url: str) -> Platform:
    """
    Classify a product URL to determine which e-commerce platform it belongs to.
    
    Args:
        url: Product URL to classify
        
    Returns:
        Platform enum indicating the detected platform
        
    Examples:
        >>> classify_url("https://www.amazon.in/dp/B0CXXXXX")
        Platform.AMAZON
        
        >>> classify_url("https://www.flipkart.com/product/p/itm123")
        Platform.FLIPKART
    """
    try:
        parsed = urlparse(url)
        hostname = parsed.hostname
        
        if not hostname:
            return Platform.UNKNOWN
        
        # Normalize hostname to lowercase
        hostname = hostname.lower()
        
        # Amazon detection
        if "amazon.in" in hostname or "amazon.com" in hostname:
            return Platform.AMAZON
        
        # Flipkart detection
        if "flipkart.com" in hostname:
            return Platform.FLIPKART
        
        # Myntra detection
        if "myntra.com" in hostname:
            return Platform.MYNTRA
        
        # Ajio detection
        if "ajio.com" in hostname:
            return Platform.AJIO
        
        # Meesho detection
        if "meesho.com" in hostname:
            return Platform.MEESHO
        
        return Platform.UNKNOWN
        
    except Exception:
        return Platform.UNKNOWN

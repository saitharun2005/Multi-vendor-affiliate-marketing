"""URL classification logic to detect e-commerce platform."""
from urllib.parse import urlparse

from models import Platform


DEDICATED_DOMAIN_MAP = {
    "amazon.in": Platform.AMAZON,
    "amazon.com": Platform.AMAZON,
    "flipkart.com": Platform.FLIPKART,
    "myntra.com": Platform.MYNTRA,
    "ajio.com": Platform.AJIO,
    "meesho.com": Platform.MEESHO,
    "jiomart.com": Platform.JIOMART,
    "croma.com": Platform.CROMA,
    "reliancedigital.in": Platform.RELIANCE_DIGITAL,
    "tatacliq.com": Platform.TATA_CLIQ,
    "nykaa.com": Platform.NYKAA,
    "nykaafashion.com": Platform.NYKAA,
    "nykaaman.com": Platform.NYKAA,
}


def _host_matches(hostname: str, domain: str) -> bool:
    return hostname == domain or hostname.endswith("." + domain)


def classify_url(url: str) -> Platform:
    """
    Classify a product URL and return only dedicated supported platforms.
    """
    try:
        parsed = urlparse(url)
        hostname = parsed.hostname
        if not hostname:
            return Platform.UNKNOWN

        hostname = hostname.lower()
        for domain, platform in DEDICATED_DOMAIN_MAP.items():
            if _host_matches(hostname, domain):
                return platform

        return Platform.UNKNOWN
    except Exception:
        return Platform.UNKNOWN

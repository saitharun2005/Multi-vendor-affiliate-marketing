"""
External price history resolution (ProductHistory.in).

Best-effort resolver that tries to map a retailer URL or product title
to a ProductHistory product page. Falls back to the platform search page.
"""

from typing import Optional, List, Tuple
from urllib.parse import urljoin
import re

import requests
from bs4 import BeautifulSoup

from config import settings


BASE_URL = "https://producthistory.in"
PLATFORM_PATHS = {
    "amazon": "/amazon-price-history",
    "flipkart": "/flipkart-price-history",
    "myntra": "/myntra-price-history",
    "ajio": "/ajio-price-history",
}
SEARCH_PARAM_KEYS = ("search", "q", "query")


def _extract_product_links(html: str, platform: Optional[str]) -> List[str]:
    soup = BeautifulSoup(html, "lxml")
    links: List[str] = []

    for tag in soup.find_all("a", href=True):
        href = tag["href"]
        if "/product/" not in href:
            continue
        absolute = urljoin(BASE_URL, href)
        links.append(absolute)

    # Prefer links that match platform keyword when possible
    if platform:
        platform_lower = platform.lower()
        preferred = [link for link in links if platform_lower in link.lower()]
        if preferred:
            return preferred

    # De-duplicate while preserving order
    seen = set()
    deduped: List[str] = []
    for link in links:
        if link in seen:
            continue
        seen.add(link)
        deduped.append(link)
    return deduped


def _extract_first_product_link(html: str, platform: Optional[str]) -> Optional[str]:
    # Quick regex scan before parsing to avoid parsing heavy pages if not needed.
    if "/product/" not in html:
        return None

    links = _extract_product_links(html, platform)
    return links[0] if links else None


def build_search_url(platform: Optional[str], query: Optional[str]) -> str:
    path = PLATFORM_PATHS.get((platform or "").lower(), "/search")
    base = urljoin(BASE_URL, path)
    if not query:
        return base

    # Default to `search` param for fallback links.
    return f"{base}?search={requests.utils.quote(query)}"


def resolve_producthistory_url(
    product_url: str,
    title: Optional[str] = None,
    platform: Optional[str] = None,
    timeout_seconds: int = 8
) -> Tuple[Optional[str], str]:
    """
    Try to resolve a ProductHistory product page URL from a retailer URL/title.

    Returns:
        (embed_url, fallback_search_url)
    """
    queries: List[str] = []
    if product_url:
        queries.append(product_url)
    if title and title not in queries:
        queries.append(title)

    candidate_paths: List[str] = []
    platform_path = PLATFORM_PATHS.get((platform or "").lower())
    if platform_path:
        candidate_paths.append(platform_path)
    candidate_paths.append("/search")

    headers = {"User-Agent": settings.user_agent}

    for path in candidate_paths:
        base_url = urljoin(BASE_URL, path)
        for query in queries:
            for key in SEARCH_PARAM_KEYS:
                try:
                    response = requests.get(
                        base_url,
                        params={key: query},
                        headers=headers,
                        timeout=timeout_seconds
                    )
                except Exception:
                    continue

                if not response.ok:
                    continue

                embed_url = _extract_first_product_link(response.text, platform)
                if embed_url:
                    return embed_url, response.url

    return None, build_search_url(platform, product_url)

"""Base extractor class for all platform-specific extractors."""
from abc import ABC, abstractmethod
import requests
import os
import re
from bs4 import BeautifulSoup
from models import ProductData, RichProductData, Platform
from config import settings
import logging
from typing import Optional, List, Dict, Any
import json

logger = logging.getLogger(__name__)


class BaseExtractor(ABC):
    """Abstract base class for product data extractors."""

    def __init__(self):
        """Initialize extractor with HTTP session."""
        self.session = requests.Session()
        self.session.headers.update({
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7',
            'Accept-Language': 'en-US,en;q=0.9',
            'Accept-Encoding': 'gzip, deflate, br',
            'Connection': 'keep-alive',
            'Upgrade-Insecure-Requests': '1',
            'Sec-Fetch-Dest': 'document',
            'Sec-Fetch-Mode': 'navigate',
            'Sec-Fetch-Site': 'none',
            'Sec-Fetch-User': '?1',
            'Cache-Control': 'max-age=0',
            'Referer': 'https://www.google.com/',
        })

    def fetch_page(self, url: str, timeout: int = 5) -> Optional[BeautifulSoup]:
        """
        Fetch and parse HTML page.

        Args:
            url: Product page URL
            timeout: Request timeout in seconds (default: 5s for faster failures)

        Returns:
            BeautifulSoup object or None if failed
        """
        try:
            if os.getenv("DISABLE_IMPERSONATION") != "1":
                try:
                    from curl_cffi import requests as crequests
                    headers = dict(self.session.headers)
                    resp = crequests.get(
                        url,
                        headers=headers,
                        impersonate="chrome110",
                        timeout=timeout,
                        allow_redirects=True
                    )
                    if resp.status_code == 200:
                        return BeautifulSoup(resp.content, 'lxml')
                except Exception as e:
                    logger.warning(f"Impersonation fetch failed for {url}: {str(e)}")

            response = self.session.get(url, timeout=(3, timeout), allow_redirects=True)
            response.raise_for_status()
            return BeautifulSoup(response.content, 'lxml')

        except requests.RequestException as e:
            logger.error(f"Failed to fetch {url}: {str(e)}")
            return None

    def fetch_page_for_rich(self, url: str, timeout: int = 10) -> Optional[BeautifulSoup]:
        """Fetch page for rich extraction; uses platform _fetch_with_impersonation if available."""
        fetch = getattr(self, '_fetch_with_impersonation', None)
        if callable(fetch):
            try:
                return fetch(url)
            except Exception as e:
                logger.warning(f"Platform fetch_with_impersonation failed: {e}")
        return self.fetch_page(url, timeout=timeout)

    @staticmethod
    def clean_text(text: Optional[str]) -> str:
        """Clean and normalize text content."""
        if not text:
            return ""
        return " ".join(text.strip().split())

    def normalize_title(self, title: str) -> str:
        """Normalize title for display."""
        return self.clean_text(title)

    def normalize_image(self, image: str) -> str:
        """Normalize image URL for display."""
        return image

    @staticmethod
    def parse_price(price_text: str) -> Optional[float]:
        """
        Parse price from text, removing currency symbols and commas.

        Examples:
            >>> BaseExtractor.parse_price("₹12,999")
            12999.0
        """
        try:
            cleaned = (price_text or "")
            cleaned = cleaned.replace('\u00e2\u201a\u00b9', '').replace('\u20b9', '').replace('Rs.', '').replace('Rs', '').replace('INR', '')
            cleaned = cleaned.replace(',', '').strip()
            # Remove any trailing period/fraction noise like "."
            cleaned = re.sub(r'[^\d.]', '', cleaned)
            return float(cleaned) if cleaned else None
        except (ValueError, AttributeError):
            return None

    @staticmethod
    def _ensure_https(url: str) -> str:
        """Ensure image URL uses https."""
        if not url:
            return url
        url = url.strip()
        if url.startswith('//'):
            return 'https:' + url
        if url.startswith('http://'):
            return 'https://' + url[7:]
        return url

    def _parse_price_value(self, value: Any) -> Optional[float]:
        """Parse price from string or number (for meta/JSON-LD)."""
        if value is None:
            return None
        if isinstance(value, (int, float)):
            return float(value)
        return self.parse_price(str(value))

    # ══════════════════════════════════════════════════════════════════════════
    # GENERIC MULTI-STRATEGY EXTRACTION (for rich extractors on all platforms)
    # ══════════════════════════════════════════════════════════════════════════

    def _extract_title_multi_strategy(self, soup: BeautifulSoup) -> Optional[str]:
        """Try multiple strategies to extract title. Used by rich extractors."""
        title = self._title_from_meta(soup)
        if title and len(title) > 2:
            return self.clean_text(title)
        title = self._title_from_jsonld(soup)
        if title and len(title) > 2:
            return self.clean_text(title)
        title = self._title_from_page_title(soup)
        if title and len(title) > 2:
            return self.clean_text(title)
        title = self._title_from_html_elements(soup)
        if title and len(title) > 2:
            return self.clean_text(title)
        title = self._title_from_scripts(soup)
        if title and len(title) > 2:
            return self.clean_text(title)
        return None

    def _extract_image_multi_strategy(self, soup: BeautifulSoup) -> Optional[str]:
        """Try multiple strategies to extract primary image. Used by rich extractors."""
        image = self._image_from_meta(soup)
        if image and 'http' in image:
            return self._ensure_https(image)
        image = self._image_from_jsonld(soup)
        if image and 'http' in image:
            return self._ensure_https(image)
        image = self._image_from_html_elements(soup)
        if image and 'http' in image:
            return self._ensure_https(image)
        image = self._image_from_scripts(soup)
        if image and 'http' in image:
            return self._ensure_https(image)
        return None

    def _extract_price_multi_strategy(self, soup: BeautifulSoup) -> Optional[float]:
        """Try multiple strategies to extract price. Used by rich extractors."""
        price = self._price_from_jsonld(soup)
        if price is not None and price > 0:
            return price
        price = self._price_from_meta(soup)
        if price is not None and price > 0:
            return price
        price = self._price_from_html_elements(soup)
        if price is not None and price > 0:
            return price
        price = self._price_from_scripts(soup)
        if price is not None and price > 0:
            return price
        price = self._price_from_regex(soup)
        if price is not None and price > 0:
            return price
        return None

    def _title_from_meta(self, soup: BeautifulSoup) -> Optional[str]:
        for prop in ['og:title', 'twitter:title']:
            meta = soup.find('meta', {'property': prop}) or soup.find('meta', {'name': prop})
            if meta and meta.get('content'):
                return self.clean_text(meta['content'])
        return None

    def _title_from_jsonld(self, soup: BeautifulSoup) -> Optional[str]:
        data = self._get_product_jsonld(soup)
        if data and data.get('name'):
            return self.clean_text(data['name'])
        return None

    def _title_from_page_title(self, soup: BeautifulSoup) -> Optional[str]:
        title_tag = soup.find('title')
        if title_tag and title_tag.get_text():
            return self.clean_text(title_tag.get_text())
        return None

    def _title_from_html_elements(self, soup: BeautifulSoup) -> Optional[str]:
        for tag, attrs in [('h1', {}), ('span', {'class': re.compile(r'product|title|name', re.I)})]:
            elem = soup.find(tag, attrs) if attrs else soup.find(tag)
            if elem and elem.get_text().strip():
                return self.clean_text(elem.get_text())
        h1 = soup.find('h1')
        if h1 and h1.get_text().strip():
            return self.clean_text(h1.get_text())
        return None

    def _title_from_scripts(self, soup: BeautifulSoup) -> Optional[str]:
        for data in self._parse_all_jsonld(soup) or []:
            if isinstance(data, dict) and data.get('name'):
                return self.clean_text(data['name'])
        return None

    def _image_from_meta(self, soup: BeautifulSoup) -> Optional[str]:
        for prop in ['og:image', 'og:image:secure_url', 'twitter:image']:
            meta = soup.find('meta', {'property': prop}) or soup.find('meta', {'name': prop})
            if meta and meta.get('content') and 'http' in meta['content']:
                return meta['content'].strip()
        return None

    def _image_from_jsonld(self, soup: BeautifulSoup) -> Optional[str]:
        data = self._get_product_jsonld(soup)
        if not data or 'image' not in data:
            return None
        img = data['image']
        if isinstance(img, str) and 'http' in img:
            return img
        if isinstance(img, list) and img:
            first = img[0]
            if isinstance(first, str) and 'http' in first:
                return first
            if isinstance(first, dict):
                return (first.get('url') or first.get('contentUrl') or '').strip() or None
        return None

    def _image_from_html_elements(self, soup: BeautifulSoup) -> Optional[str]:
        for attr in ('data-old-hires', 'data-src', 'data-zoom-image', 'src'):
            for img in soup.find_all('img'):
                val = img.get(attr)
                if val and 'http' in val and not any(x in val.lower() for x in ['logo', 'icon', 'sprite', 'pixel']):
                    return val.strip()
        return None

    def _image_from_scripts(self, soup: BeautifulSoup) -> Optional[str]:
        for script in self._parse_all_scripts(soup) or []:
            if not script:
                continue
            matches = re.findall(r'https?://[^\s"\'<>]+\.(?:jpg|jpeg|png|webp)', script)
            for m in matches:
                if 'http' in m and not any(x in m.lower() for x in ['logo', 'icon', 'sprite']):
                    return m
        return None

    def _price_from_meta(self, soup: BeautifulSoup) -> Optional[float]:
        for prop in ['product:price:amount', 'og:price:amount']:
            meta = soup.find('meta', {'property': prop})
            if meta and meta.get('content'):
                p = self._parse_price_value(meta['content'])
                if p and p > 0:
                    return p
        return None

    def _price_from_jsonld(self, soup: BeautifulSoup) -> Optional[float]:
        data = self._get_product_jsonld(soup)
        if not data or 'offers' not in data:
            return None
        offers = data['offers']
        if isinstance(offers, dict) and 'price' in offers:
            return self._parse_price_value(offers.get('price'))
        if isinstance(offers, dict) and 'lowPrice' in offers:
            return self._parse_price_value(offers.get('lowPrice'))
        if isinstance(offers, list) and offers:
            return self._parse_price_value(offers[0].get('price') if isinstance(offers[0], dict) else None)
        return None

    def _price_from_html_elements(self, soup: BeautifulSoup) -> Optional[float]:
        price_pattern = re.compile(r'[\u20b9₹]?\s*[\d,]+(?:\.\d{2})?')
        for elem in soup.find_all(string=price_pattern):
            if elem and isinstance(elem, str):
                p = self.parse_price(elem)
                if p and p > 10:
                    return p
        for elem in soup.find_all(['span', 'div', 'p'], class_=re.compile(r'price|amount|selling', re.I)):
            if elem.get_text():
                p = self.parse_price(elem.get_text())
                if p and p > 10:
                    return p
        return None

    def _price_from_scripts(self, soup: BeautifulSoup) -> Optional[float]:
        for data in self._parse_all_jsonld(soup) or []:
            if not isinstance(data, dict) or 'offers' not in data:
                continue
            offers = data['offers']
            if isinstance(offers, dict) and offers.get('price') is not None:
                p = self._parse_price_value(offers.get('price'))
                if p and p > 0:
                    return p
            if isinstance(offers, list) and offers and isinstance(offers[0], dict):
                p = self._parse_price_value(offers[0].get('price'))
                if p and p > 0:
                    return p
        return None

    def _price_from_regex(self, soup: BeautifulSoup) -> Optional[float]:
        text = soup.get_text() if hasattr(soup, 'get_text') else str(soup)
        matches = re.findall(r'["\']?(?:price|amount|sellingPrice|lowPrice)["\']?\s*[:=]\s*["\']?([\d,.]+)', text, re.I)
        for m in matches:
            p = self.parse_price(m)
            if p and p > 10:
                return p
        matches = re.findall(r'[\u20b9₹]\s*([\d,]+(?:\.\d{2})?)', text)
        for m in matches:
            p = self.parse_price(m)
            if p and p > 10:
                return p
        return None


    def _parse_all_jsonld(self, soup: BeautifulSoup) -> List[Dict[str, Any]]:
        """Parse all JSON-LD structured data from page (cached)."""
        if soup is None:
            return []
        cache = getattr(soup, '_jsonld_cache', None)
        if not isinstance(cache, list):
            soup._jsonld_cache = []
            scripts = soup.find_all('script', {'type': 'application/ld+json'})
            for script in scripts:
                if script.string:
                    try:
                        data = json.loads(script.string)
                        if isinstance(data, list):
                            soup._jsonld_cache.extend(data)
                        elif isinstance(data, dict):
                            soup._jsonld_cache.append(data)
                    except (json.JSONDecodeError, AttributeError):
                        continue
            cache = soup._jsonld_cache
        return cache

    def _get_product_jsonld(self, soup: BeautifulSoup) -> Optional[Dict[str, Any]]:
        """Get the first Product-type JSON-LD object from page."""
        all_jsonld = self._parse_all_jsonld(soup) or []
        for item in all_jsonld:
            if item.get('@type') in ['Product', 'ItemPage']:
                return item
        return None

    def _parse_all_scripts(self, soup: BeautifulSoup) -> List[str]:
        """Get all script tag contents from page (cached)."""
        if soup is None:
            return []
        cache = getattr(soup, '_scripts_cache', None)
        if not isinstance(cache, list):
            soup._scripts_cache = []
            scripts = soup.find_all('script')
            for script in scripts:
                if script.string:
                    soup._scripts_cache.append(script.string)
            cache = soup._scripts_cache
        return cache

    # ══════════════════════════════════════════════════════════════════════════
    # RICH EXTRACTION HELPERS  (shared across all platform extractors)
    # ══════════════════════════════════════════════════════════════════════════

    @staticmethod
    def _compute_discount(original: Optional[float], discounted: Optional[float]) -> tuple:
        """Return (discount_percent, discount_amount) from prices."""
        if original and discounted and original > discounted:
            amount = round(original - discounted, 2)
            percent = round((amount / original) * 100, 2)
            return percent, amount
        return None, None

    def _rating_from_jsonld(self, soup: BeautifulSoup) -> tuple:
        """Extract (average_rating, total_ratings_count) from JSON-LD aggregateRating."""
        data = self._get_product_jsonld(soup)
        if not data:
            return None, None
        agg = data.get('aggregateRating', {})
        if not agg:
            return None, None
        try:
            rating = float(agg.get('ratingValue') or agg.get('bestRating') or 0) or None
        except (ValueError, TypeError):
            rating = None
        try:
            count_raw = agg.get('reviewCount') or agg.get('ratingCount') or agg.get('userInteractionCount')
            count = int(str(count_raw).replace(',', '')) if count_raw else None
        except (ValueError, TypeError):
            count = None
        return rating, count

    def _breadcrumb_categories(self, soup: BeautifulSoup) -> List[str]:
        """
        Try to extract breadcrumb categories from common HTML patterns.
        Returns a list of category strings (from top to bottom of breadcrumb).
        """
        cats: List[str] = []

        # Pattern 1: schema.org BreadcrumbList JSON-LD
        for item in self._parse_all_jsonld(soup):
            if item.get('@type') == 'BreadcrumbList':
                elements = item.get('itemListElement', [])
                cats = [e.get('name', '').strip() for e in elements if e.get('name')]
                if cats:
                    return cats

        # Pattern 2: common breadcrumb nav selectors
        crumb_selectors = [
            ('nav', {'aria-label': 'breadcrumb'}),
            ('ol', {'class': 'a-unordered-list a-horizontal a-size-small'}),  # Amazon
            ('div', {'class': '_2whKao'}),   # Flipkart
            ('ul', {'class': 'breadcrumb'}),
        ]
        for tag, attrs in crumb_selectors:
            nav = soup.find(tag, attrs)
            if nav:
                items = nav.find_all(['li', 'span', 'a'])
                cats = [self.clean_text(i.get_text()) for i in items if self.clean_text(i.get_text())]
                if cats:
                    return cats

        return cats

    def _extract_specs_from_table(self, soup: BeautifulSoup,
                                   table_selectors: List[tuple] = None) -> Dict[str, Any]:
        """
        Generic spec table extractor.
        Tries provided selectors then falls back to any <table> with th/td pairs.
        """
        specs: Dict[str, Any] = {}

        def _parse_table(table_elem) -> Dict[str, Any]:
            result: Dict[str, Any] = {}
            rows = table_elem.find_all('tr')
            for row in rows:
                th = row.find('th')
                td = row.find('td')
                if th and td:
                    key = self.clean_text(th.get_text())
                    val = self.clean_text(td.get_text())
                    if key and val:
                        result[key] = val
            return result

        if table_selectors:
            for tag, attrs in table_selectors:
                elem = soup.find(tag, attrs)
                if elem:
                    # It might be the table itself or a container
                    table = elem if elem.name == 'table' else elem.find('table')
                    if table:
                        specs.update(_parse_table(table))

        # Fallback: scan all tables for key-value pairs
        if not specs:
            for table in soup.find_all('table'):
                parsed = _parse_table(table)
                if len(parsed) >= 2:
                    specs.update(parsed)

        return specs or None

    def _all_images_from_soup(self, soup: BeautifulSoup,
                               img_selectors: List[tuple] = None,
                               script_pattern: str = None) -> List[str]:
        """
        Collect all unique product image URLs.
        Tries provided HTML selectors and an optional script regex pattern.
        Falls back to JSON-LD image array.
        """
        seen = set()
        images: List[str] = []

        def _add(url: str):
            url = url.strip()
            if url and url.startswith('http') and url not in seen:
                seen.add(url)
                images.append(url)

        # Try JSON-LD first
        data = self._get_product_jsonld(soup)
        if data:
            raw = data.get('image', [])
            if isinstance(raw, str):
                _add(raw)
            elif isinstance(raw, list):
                for i in raw:
                    if isinstance(i, str):
                        _add(i)
                    elif isinstance(i, dict):
                        _add(i.get('url', '') or i.get('contentUrl', ''))

        # HTML selectors
        if img_selectors:
            for tag, attrs in img_selectors:
                for elem in soup.find_all(tag, attrs):
                    for attr in ('data-old-hires', 'data-src', 'src', 'data-zoom-image'):
                        val = elem.get(attr, '')
                        if val and 'http' in val:
                            _add(val)

        # Script regex
        if script_pattern:
            for script in self._parse_all_scripts(soup):
                matches = re.findall(script_pattern, script)
                for m in matches:
                    _add(m)

        return images if images else None

    # ══════════════════════════════════════════════════════════════════════════
    # RICH EXTRACTION ENTRY POINT
    # ══════════════════════════════════════════════════════════════════════════

    def extract_rich(self, url: str) -> RichProductData:
        """
        Extract rich product data. 

        Default implementation calls extract() for base fields and then adds
        extra fields via platform-specific override helpers. Subclasses should
        override this method to add platform-specific rich data.

        Returns RichProductData with fields set to null when not extractable.
        """
        # Start from basic extract (gives us title/image/price/store)
        try:
            basic = self.extract(url)
        except Exception as e:
            logger.error(f"Base extract failed for rich extraction: {e}")
            basic = None

        rich = RichProductData()
        rich.url = url

        if basic:
            rich.title = basic.title
            rich.image = basic.image
            rich.discounted_price = basic.price
            rich.store = basic.store.value if basic.store else None

        return rich

    # ══════════════════════════════════════════════════════════════════════════
    # ABSTRACT / REQUIRED METHODS
    # ══════════════════════════════════════════════════════════════════════════

    @abstractmethod
    def extract(self, url: str) -> ProductData:
        """
        Extract product data from URL.

        Returns:
            ProductData object with extracted information
        """
        pass

    def fetch_json(self, url: str, headers: dict = None, timeout: int = 10) -> Optional[Dict[str, Any]]:
        """Fetch JSON data from an API endpoint with impersonation."""
        try:
            from curl_cffi import requests as crequests
            full_headers = dict(self.session.headers)
            if headers:
                full_headers.update(headers)
            
            resp = crequests.get(
                url,
                headers=full_headers,
                impersonate="chrome110",
                timeout=timeout
            )
            if resp.status_code == 200:
                return resp.json()
        except Exception as e:
            logger.warning(f"JSON fetch failed for {url}: {e}")
        return None

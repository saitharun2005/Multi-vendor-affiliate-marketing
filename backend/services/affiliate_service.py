import asyncio
import logging
import os
import time
from typing import Dict, Any, Optional
import httpx
from urllib.parse import urlparse, parse_qs, urlencode, urlunparse

logger = logging.getLogger(__name__)

CUELINKS_API_URL = "https://www.cuelinks.com/api/v2/links"
CUELINKS_API_KEY = os.getenv("CUELINKS_API_KEY", "bGljVjEjxry3whmc2-6BfBBItyfGLcyMkK96umS-o0A")
AMAZON_AFFILIATE_TAG = os.getenv("AMAZON_AFFILIATE_TAG", "affliatema07e-21")

# Lightweight in-memory caches to avoid hammering Cuelinks on repeated failures.
_affiliate_cache: Dict[str, Dict[str, Any]] = {}
_unsupported_domain_cache: Dict[str, float] = {}

_SUCCESS_TTL_SECONDS = 6 * 60 * 60
_FAILURE_TTL_SECONDS = 15 * 60
_UNSUPPORTED_DOMAIN_TTL_SECONDS = 6 * 60 * 60


def _now() -> float:
    return time.time()


def _get_hostname(url: str) -> str:
    try:
        return (urlparse(url).hostname or "").lower()
    except Exception:
        return ""


def _excerpt(text: str, limit: int = 220) -> str:
    if not text:
        return ""
    normalized = " ".join(str(text).split())
    return normalized[:limit] + ("..." if len(normalized) > limit else "")


class AffiliateService:
    @staticmethod
    def _cache_get(url: str) -> Optional[Dict[str, Any]]:
        entry = _affiliate_cache.get(url)
        if not entry:
            return None
        if entry.get("expires_at", 0) <= _now():
            _affiliate_cache.pop(url, None)
            return None
        return entry

    @staticmethod
    def _cache_set(url: str, profit_link: str, source: str, reason: Optional[str], ttl: int) -> None:
        _affiliate_cache[url] = {
            "profit_link": profit_link,
            "source": source,
            "reason": reason,
            "expires_at": _now() + ttl,
        }

    @staticmethod
    def _is_domain_temporarily_unsupported(hostname: str) -> bool:
        if not hostname:
            return False
        until = _unsupported_domain_cache.get(hostname)
        if not until:
            return False
        if until <= _now():
            _unsupported_domain_cache.pop(hostname, None)
            return False
        return True

    @staticmethod
    def _mark_domain_unsupported(hostname: str) -> None:
        if not hostname:
            return
        _unsupported_domain_cache[hostname] = _now() + _UNSUPPORTED_DOMAIN_TTL_SECONDS

    @staticmethod
    def _amazon_affiliate_link(url: str) -> str:
        parsed = urlparse(url)
        params = parse_qs(parsed.query)
        params["tag"] = [AMAZON_AFFILIATE_TAG]
        new_query = urlencode(params, doseq=True)
        return urlunparse(parsed._replace(query=new_query))

    @staticmethod
    def _extract_cuelinks_url(payload: Any) -> Optional[str]:
        # Common response shapes:
        # - {"short_url": "..."} or {"url": "..."}
        # - [{"short_url":"..."}]
        if isinstance(payload, dict):
            val = payload.get("short_url") or payload.get("url")
            if isinstance(val, str) and val.strip():
                return val.strip()
        elif isinstance(payload, list):
            for item in payload:
                if isinstance(item, dict):
                    val = item.get("short_url") or item.get("url")
                    if isinstance(val, str) and val.strip():
                        return val.strip()
        return None

    @staticmethod
    async def generate_profit_link_with_meta(url: str) -> Dict[str, Optional[str]]:
        """
        Generate affiliate/profit link with source+reason metadata.
        """
        if not url:
            return {"profit_link": url, "source": "original", "reason": "empty_url"}

        cached = AffiliateService._cache_get(url)
        if cached:
            return {
                "profit_link": cached["profit_link"],
                "source": cached["source"],
                "reason": cached.get("reason"),
            }

        domain = url.lower()
        hostname = _get_hostname(url)

        # 1) Amazon local conversion
        if "amazon" in domain or "amzn" in domain:
            try:
                converted = AffiliateService._amazon_affiliate_link(url)
                AffiliateService._cache_set(
                    url=url,
                    profit_link=converted,
                    source="amazon",
                    reason=None,
                    ttl=_SUCCESS_TTL_SECONDS,
                )
                return {"profit_link": converted, "source": "amazon", "reason": None}
            except Exception as e:
                logger.error(f"Amazon conversion error: {e}")
                AffiliateService._cache_set(
                    url=url,
                    profit_link=url,
                    source="original",
                    reason="amazon_conversion_error",
                    ttl=_FAILURE_TTL_SECONDS,
                )
                return {"profit_link": url, "source": "original", "reason": "amazon_conversion_error"}

        # 2) Skip Cuelinks for recently unsupported merchant domains
        if AffiliateService._is_domain_temporarily_unsupported(hostname):
            reason = "campaign_not_found_cached"
            AffiliateService._cache_set(
                url=url,
                profit_link=url,
                source="original",
                reason=reason,
                ttl=_FAILURE_TTL_SECONDS,
            )
            return {"profit_link": url, "source": "original", "reason": reason}

        # 3) Cuelinks conversion with retry/backoff for transient server errors
        if not CUELINKS_API_KEY:
            reason = "cuelinks_api_key_missing"
            AffiliateService._cache_set(
                url=url,
                profit_link=url,
                source="original",
                reason=reason,
                ttl=_FAILURE_TTL_SECONDS,
            )
            return {"profit_link": url, "source": "original", "reason": reason}

        headers = {
            "Authorization": f"Token token={CUELINKS_API_KEY}",
            "Content-Type": "application/json",
        }

        max_attempts = 3
        timeout = httpx.Timeout(6.0, connect=3.0)
        async with httpx.AsyncClient(timeout=timeout) as client:
            for attempt in range(1, max_attempts + 1):
                try:
                    response = await client.get(CUELINKS_API_URL, params={"url": url}, headers=headers)
                    status = response.status_code

                    if status == 200:
                        try:
                            payload = response.json()
                        except Exception:
                            payload = None
                        converted = AffiliateService._extract_cuelinks_url(payload)
                        if converted:
                            AffiliateService._cache_set(
                                url=url,
                                profit_link=converted,
                                source="cuelinks",
                                reason=None,
                                ttl=_SUCCESS_TTL_SECONDS,
                            )
                            return {"profit_link": converted, "source": "cuelinks", "reason": None}

                        reason = "cuelinks_empty_response"
                        logger.warning(
                            "Cuelinks returned 200 without usable link for %s. body=%s",
                            hostname,
                            _excerpt(response.text),
                        )
                        AffiliateService._cache_set(
                            url=url,
                            profit_link=url,
                            source="original",
                            reason=reason,
                            ttl=_FAILURE_TTL_SECONDS,
                        )
                        return {"profit_link": url, "source": "original", "reason": reason}

                    body_excerpt = _excerpt(response.text)

                    # Permanent unsupported campaign for this merchant
                    if status == 404 and "campaign not found" in (response.text or "").lower():
                        AffiliateService._mark_domain_unsupported(hostname)
                        reason = "campaign_not_found"
                        logger.warning(
                            "Cuelinks campaign not found for %s (status 404). body=%s",
                            hostname,
                            body_excerpt,
                        )
                        AffiliateService._cache_set(
                            url=url,
                            profit_link=url,
                            source="original",
                            reason=reason,
                            ttl=_FAILURE_TTL_SECONDS,
                        )
                        return {"profit_link": url, "source": "original", "reason": reason}

                    # Transient upstream errors - retry with backoff
                    if status in (429, 500, 502, 503, 504) and attempt < max_attempts:
                        logger.warning(
                            "Cuelinks transient error %s for %s (attempt %s/%s). Retrying.",
                            status,
                            hostname,
                            attempt,
                            max_attempts,
                        )
                        await asyncio.sleep(0.35 * attempt)
                        continue

                    reason = f"cuelinks_http_{status}"
                    logger.warning(
                        "Cuelinks API returned %s for %s. body=%s",
                        status,
                        hostname,
                        body_excerpt,
                    )
                    AffiliateService._cache_set(
                        url=url,
                        profit_link=url,
                        source="original",
                        reason=reason,
                        ttl=_FAILURE_TTL_SECONDS,
                    )
                    return {"profit_link": url, "source": "original", "reason": reason}

                except (httpx.ConnectError, httpx.ReadTimeout, httpx.ConnectTimeout, httpx.RemoteProtocolError) as e:
                    if attempt < max_attempts:
                        logger.warning(
                            "Cuelinks network error for %s (attempt %s/%s): %s. Retrying.",
                            hostname,
                            attempt,
                            max_attempts,
                            type(e).__name__,
                        )
                        await asyncio.sleep(0.35 * attempt)
                        continue
                    reason = "cuelinks_network_error"
                    logger.error(f"Cuelinks generation error for {hostname}: {type(e).__name__}")
                    AffiliateService._cache_set(
                        url=url,
                        profit_link=url,
                        source="original",
                        reason=reason,
                        ttl=_FAILURE_TTL_SECONDS,
                    )
                    return {"profit_link": url, "source": "original", "reason": reason}
                except Exception as e:
                    reason = "cuelinks_unhandled_error"
                    logger.error(f"Cuelinks generation error for {hostname}: {e}")
                    AffiliateService._cache_set(
                        url=url,
                        profit_link=url,
                        source="original",
                        reason=reason,
                        ttl=_FAILURE_TTL_SECONDS,
                    )
                    return {"profit_link": url, "source": "original", "reason": reason}

        # Defensive fallback (should not generally reach)
        reason = "cuelinks_fallback"
        AffiliateService._cache_set(
            url=url,
            profit_link=url,
            source="original",
            reason=reason,
            ttl=_FAILURE_TTL_SECONDS,
        )
        return {"profit_link": url, "source": "original", "reason": reason}

    @staticmethod
    async def generate_profit_link(url: str) -> str:
        """
        Backward-compatible interface: returns only URL.
        """
        result = await AffiliateService.generate_profit_link_with_meta(url)
        return result.get("profit_link") or url


"""
DuckDuckGo-based fallback search for Croma, Nykaa and other platforms
that don't expose a public search API.
"""
import sys, json, re, urllib.parse
sys.stdout.reconfigure(encoding='utf-8')
import httpx
from bs4 import BeautifulSoup

def ddg_search_platform(query: str, platform: str, max_results: int = 5) -> list[dict]:
    """
    Use DuckDuckGo HTML search to find product pages for a specific platform.
    Returns list of dicts with url, title.
    """
    # DDG site: operator to restrict to platform
    platform_map = {
        'croma': 'site:croma.com',
        'nykaa': 'site:nykaa.com',
        'reliancedigital': 'site:reliancedigital.in',
        'tatacliq': 'site:tatacliq.com',
        'vijaysales': 'site:vijaysales.com',
    }
    site_filter = platform_map.get(platform.lower(), '')
    search_q = f"{query} {site_filter}".strip()
    
    headers = {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml',
    }
    
    r = httpx.get(
        f'https://html.duckduckgo.com/html/?q={urllib.parse.quote_plus(search_q)}',
        headers=headers,
        timeout=8
    )
    
    if r.status_code != 200:
        return []
    
    soup = BeautifulSoup(r.text, 'html.parser')
    results = []
    
    for a in soup.find_all('a', class_='result__a'):
        href = a.get('href', '')
        if 'uddg=' not in href:
            continue
        url = urllib.parse.unquote(href.split('uddg=')[1].split('&')[0])
        title = a.get_text(separator=' ').strip()
        
        # Validate it's actually from the target platform
        domain = platform_map.get(platform.lower(), '').replace('site:', '')
        if domain and domain not in url:
            continue
        
        results.append({'url': url, 'title': title})
        if len(results) >= max_results:
            break
    
    return results

# Test it
results = ddg_search_platform('samsung galaxy s23', 'croma')
for r in results:
    print(r['url'][:80])
    print(' ', r['title'][:60])

import sys, json
sys.stdout.reconfigure(encoding='utf-8')
import httpx

# Croma has an internal API - try it via curl_cffi
from curl_cffi import requests as crequests

headers = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Accept': 'application/json, text/javascript, */*; q=0.01',
    'Referer': 'https://www.croma.com/search/?text=samsung+galaxy+s23',
    'x-requested-with': 'XMLHttpRequest',
}

# Try v2 search endpoint
urls_to_try = [
    'https://api.croma.com/searchB?q=samsung+galaxy+s23&currentPage=0&pageSize=5',
    'https://www.croma.com/api/search?text=samsung+galaxy+s23',
    'https://www.croma.com/api/2.0/search?currentPage=0&pageSize=5&query=samsung+galaxy+s23',
]

for url in urls_to_try:
    try:
        r = crequests.get(url, headers=headers, impersonate='chrome110', timeout=8)
        print(f'\nURL: {url}')
        print(f'Status: {r.status_code}')
        if r.status_code == 200:
            try:
                data = r.json()
                print(json.dumps(data, indent=2)[:1000])
            except:
                print(r.text[:300])
    except Exception as e:
        print(f'Error: {e}')

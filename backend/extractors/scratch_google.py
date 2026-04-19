from curl_cffi import requests
from bs4 import BeautifulSoup
import re
import json

def test():
    resp = requests.get('https://www.google.com/search?tbm=shop&q=iphone+13', impersonate='chrome110')
    print('status:', resp.status_code)
    # the JSON string is often inside a script tag starting with AF_initDataCallback
    match = re.search(r'AF_initDataCallback\(\{key:\s*\'ds:1\'[^\}]*data:([^<]+)\}\);', resp.text)
    if match:
        print('FOUND DATA BLOCK!')
    else:
        print('No AF_initDataCallback found.')
        
    # Another approach: just look for URLs
    
    links = set(re.findall(r'/url\?url=https?://[a-zA-Z0-9\.\-]+\.[a-zA-Z]{2,}(?::\d+)?(?:/[^\"\']*)?', resp.text))
    print('Found links:', len(links))
    for l in list(links)[:10]:
        print(l)

    prices = re.findall(r'(?:₹|Rs\.?)\s*(\d+(?:,\d+)?)', resp.text)
    print('Found prices:', len(prices))

if __name__ == '__main__':
    test()

"""Debug script to see what Amazon actually returns."""
import sys
sys.path.insert(0, '.')

from extractors.amazon import AmazonExtractor
from bs4 import BeautifulSoup

url = "https://www.amazon.in/iQOO-Storage-Fastest-Snapdragon-Processor/dp/B0FYGBSKFB/"

extractor = AmazonExtractor()
soup = extractor.fetch_page(url)

if soup:
    print("=" * 60)
    print("PAGE FETCHED SUCCESSFULLY")
    print("=" * 60)
    
    # Check for title
    print("\n1. Checking #productTitle:")
    elem = soup.find('span', {'id': 'productTitle'})
    print(f"   Found: {elem is not None}")
    if elem:
        print(f"   Text: {elem.get_text()[:100]}")
    
    print("\n2. Checking meta og:title:")
    elem = soup.find('meta', {'property': 'og:title'})
    print(f"   Found: {elem is not None}")
    if elem:
        print(f"   Content: {elem.get('content', '')[:100]}")
    
    print("\n3. Checking any h1:")
    elem = soup.find('h1')
    print(f"   Found: {elem is not None}")
    if elem:
        print(f"   Text: {elem.get_text()[:100]}")
    
    print("\n4. Checking page title:")
    elem = soup.find('title')
    print(f"   Found: {elem is not None}")
    if elem:
        print(f"   Text: {elem.get_text()[:100]}")
    
    # Check for image
    print("\n5. Checking #landingImage:")
    elem = soup.find('img', {'id': 'landingImage'})
    print(f"   Found: {elem is not None}")
    
    print("\n6. Checking meta og:image:")
    elem = soup.find('meta', {'property': 'og:image'})
    print(f"   Found: {elem is not None}")
    if elem:
        print(f"   Content: {elem.get('content', '')[:100]}")
    
    # Check if it's a bot detection page
    print("\n7. Checking for bot detection:")
    if "robot" in soup.get_text().lower() or "captcha" in soup.get_text().lower():
        print("   WARNING: Amazon is blocking the request!")
    else:
        print("   OK: No bot detection found")
    
    print("\n" + "=" * 60)
else:
    print("❌ Failed to fetch page")

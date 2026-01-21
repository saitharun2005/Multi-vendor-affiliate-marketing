"""Simple test script to verify URL classification and extractors."""
import sys
sys.path.insert(0, '.')

from url_classifier import classify_url
from models import Platform

# Test URLs
test_urls = [
    ("https://www.amazon.in/dp/B0CHX1W1XY", Platform.AMAZON),
    ("https://www.flipkart.com/apple-iphone-15-black-128-gb/p/itm6d92fa7700dc0", Platform.FLIPKART),
    ("https://www.myntra.com/tshirts/roadster/roadster-men-navy-blue-printed-round-neck-t-shirt/1234567/buy", Platform.MYNTRA),
    ("https://www.ajio.com/nike-men-solid-regular-fit-t-shirt/p/1234567", Platform.AJIO),
    ("https://www.meesho.com/product/1234567", Platform.MEESHO),
    ("https://www.example.com/product", Platform.UNKNOWN),
]

print("Testing URL Classification...")
print("=" * 60)

all_passed = True
for url, expected in test_urls:
    result = classify_url(url)
    status = "✓" if result == expected else "✗"
    if result != expected:
        all_passed = False
    print(f"{status} {url[:50]}...")
    print(f"  Expected: {expected.value}, Got: {result.value}")
    print()

if all_passed:
    print("✓ All URL classification tests passed!")
else:
    print("✗ Some tests failed")
    sys.exit(1)

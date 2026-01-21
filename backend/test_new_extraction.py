"""Test the new meta-tag based extraction."""
import sys
sys.path.insert(0, '.')

from extractors.amazon import AmazonExtractor
from extractors.flipkart import FlipkartExtractor

print("=" * 70)
print("TESTING NEW META-TAG EXTRACTION STRATEGY")
print("=" * 70)

# Test Amazon
print("\n1. Testing Amazon Extractor...")
print("-" * 70)
amazon_url = "https://www.amazon.in/dp/B0CHX1W1XY"
try:
    extractor = AmazonExtractor()
    result = extractor.extract(amazon_url)
    print(f"✓ SUCCESS!")
    print(f"  Title: {result.title[:60]}...")
    print(f"  Price: ₹{result.price if result.price else 'N/A'}")
    print(f"  Image: {result.image[:60]}...")
except Exception as e:
    print(f"✗ FAILED: {str(e)}")

# Test Flipkart
print("\n2. Testing Flipkart Extractor...")
print("-" * 70)
flipkart_url = "https://www.flipkart.com/apple-iphone-15-black-128-gb/p/itm6d92fa7700dc0"
try:
    extractor = FlipkartExtractor()
    result = extractor.extract(flipkart_url)
    print(f"✓ SUCCESS!")
    print(f"  Title: {result.title[:60]}...")
    print(f"  Price: ₹{result.price if result.price else 'N/A'}")
    print(f"  Image: {result.image[:60]}...")
except Exception as e:
    print(f"✗ FAILED: {str(e)}")

print("\n" + "=" * 70)
print("Test complete! Backend will auto-reload with these changes.")
print("=" * 70)

"""Test the backend API with a real product URL."""
import requests
import json

API_URL = "http://localhost:8000"

# Test health endpoint
print("Testing /health endpoint...")
try:
    response = requests.get(f"{API_URL}/health")
    print(f"Status: {response.status_code}")
    print(f"Response: {json.dumps(response.json(), indent=2)}")
    print()
except Exception as e:
    print(f"Error: {e}\n")

# Test preview endpoint with Amazon URL
print("Testing /preview endpoint with Amazon URL...")
test_url = "https://www.amazon.in/dp/B0CHX1W1XY"
try:
    response = requests.post(
        f"{API_URL}/preview",
        json={"url": test_url},
        timeout=30
    )
    print(f"Status: {response.status_code}")
    if response.status_code == 200:
        data = response.json()
        print(f"Title: {data.get('title', 'N/A')[:80]}...")
        print(f"Price: {data.get('price', 'N/A')}")
        print(f"Store: {data.get('store', 'N/A')}")
        print(f"Image: {data.get('image', 'N/A')[:80]}...")
    else:
        print(f"Error Response: {response.text}")
except Exception as e:
    print(f"Error: {e}")

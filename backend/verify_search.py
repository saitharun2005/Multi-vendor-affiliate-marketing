import sys, asyncio, httpx, time, json
sys.stdout.reconfigure(encoding='utf-8')

async def test_search(query):
    print(f"\n--- Testing Query: '{query}' ---")
    start = time.time()
    async with httpx.AsyncClient() as client:
        try:
            r = await client.post(
                'http://localhost:8000/compare/',
                json={'query': query},
                timeout=30.0
            )
            elapsed = time.time() - start
            print(f"Status: {r.status_code} | Time: {elapsed:.2f}s")
            
            if r.status_code == 200:
                data = r.json()
                print(f"Results Found: {len(data)}")
                for p in data:
                    print(f" [{p.get('store')}] {p.get('title')[:50]}")
                    print(f"    Price: {p.get('price')} | Image: {'Yes' if p.get('image') else 'No'} | URL: {p.get('url')[:60]}...")
            else:
                print(r.text)
        except Exception as e:
            print(f"Error: {e}")

async def main():
    # Test cases
    await test_search('iphone 15 pro')
    await test_search('macbook air m1')
    await test_search('samsung galaxy s24 ultra')

if __name__ == "__main__":
    asyncio.run(main())

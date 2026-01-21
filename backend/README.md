# DealDrop Backend

Python FastAPI backend for product preview extraction.

## Setup

1. **Create virtual environment:**
```bash
python -m venv venv
```

2. **Activate virtual environment:**
```bash
# Windows
venv\Scripts\activate

# Linux/Mac
source venv/bin/activate
```

3. **Install dependencies:**
```bash
pip install -r requirements.txt
```

4. **Configure environment:**
```bash
# Copy example env file
cp .env.example .env

# Edit .env with your Supabase credentials
```

5. **Run the server:**
```bash
# Development mode with auto-reload
python main.py

# Or using uvicorn directly
uvicorn main:app --reload
```

## API Documentation

Once running, visit:
- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc

## Endpoints

### POST /preview
Extract product data from URL.

**Request:**
```json
{
  "url": "https://www.amazon.in/dp/B0CXXXXX"
}
```

**Response:**
```json
{
  "title": "Apple iPhone 15 (128GB) - Black",
  "image": "https://m.media-amazon.com/images/I/71xb2xkN5qL._SL1500_.jpg",
  "price": 69999.0,
  "currency": "INR",
  "store": "amazon",
  "url": "https://www.amazon.in/dp/B0CHX1W1XY"
}
```

### GET /health
Health check with cache statistics.

### POST /cache/clear
Clear all cached data.

## Supported Platforms

- ✅ Amazon India
- ✅ Flipkart
- 🔜 Myntra (coming soon)
- 🔜 Ajio (coming soon)
- 🔜 Meesho (coming soon)

## Architecture

```
backend/
├── main.py              # FastAPI application
├── config.py            # Configuration management
├── models.py            # Pydantic models
├── url_classifier.py    # Platform detection
├── cache_manager.py     # Caching layer
└── extractors/
    ├── base.py          # Base extractor class
    ├── amazon.py        # Amazon extractor
    └── flipkart.py      # Flipkart extractor
```

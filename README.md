# DealDrop - Product Preview System

Modern e-commerce product preview application with Python FastAPI backend and React frontend.

## 🚀 Quick Start

### Backend Setup

1. **Navigate to backend directory:**
```bash
cd backend
```

2. **Create virtual environment:**
```bash
python -m venv venv
```

3. **Activate virtual environment:**
```bash
# Windows
venv\Scripts\activate

# Linux/Mac
source venv/bin/activate
```

4. **Install dependencies:**
```bash
pip install -r requirements.txt
```

5. **Configure environment:**
```bash
# Copy example env file
cp .env.example .env

# Edit .env with your Supabase credentials (optional for MVP)
```

6. **Run the backend:**
```bash
python main.py
```

Backend will be available at `http://localhost:8000`

### Frontend Setup

1. **Navigate to web directory:**
```bash
cd web
```

2. **Install dependencies:**
```bash
npm install
```

3. **Run development server:**
```bash
npm run dev
```

Frontend will be available at `http://localhost:5173`

## 📋 Features

### ✅ Implemented
- **URL Classification**: Automatic platform detection (Amazon, Flipkart, Myntra, Ajio, Meesho)
- **Product Scraping**: Extract title, image, and price from product pages
- **Caching System**: 6-hour TTL cache to prevent excessive scraping
- **Modern UI**: Glassmorphism design with gradients and animations
- **Responsive Design**: Mobile-friendly interface
- **Error Handling**: Graceful fallbacks for failed extractions

### 🔜 Coming Soon
- Myntra, Ajio, Meesho extractors
- Price history tracking
- Affiliate link conversion
- User authentication
- Deal saving functionality

## 🏗️ Architecture

```
DealDrop/
├── backend/                 # Python FastAPI backend
│   ├── extractors/         # Platform-specific scrapers
│   │   ├── base.py        # Base extractor class
│   │   ├── amazon.py      # Amazon extractor
│   │   └── flipkart.py    # Flipkart extractor
│   ├── main.py            # FastAPI application
│   ├── config.py          # Configuration management
│   ├── models.py          # Pydantic models
│   ├── url_classifier.py  # Platform detection
│   └── cache_manager.py   # Caching layer
│
└── web/                    # React frontend
    ├── src/
    │   ├── components/    # React components
    │   ├── services/      # API client
    │   ├── App.tsx        # Main app component
    │   └── index.css      # Design system
    └── package.json

```

## 🛠️ Tech Stack

### Backend
- **FastAPI**: Modern Python web framework
- **BeautifulSoup4**: HTML parsing
- **Requests**: HTTP client
- **Pydantic**: Data validation
- **Cachetools**: In-memory caching

### Frontend
- **React 19**: UI library
- **TypeScript**: Type safety
- **Vite**: Build tool
- **Lucide React**: Icons
- **CSS3**: Modern styling with glassmorphism

## 📖 API Documentation

Once the backend is running, visit:
- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc

### Main Endpoint

**POST /preview**

Extract product data from URL.

```json
// Request
{
  "url": "https://www.amazon.in/dp/B0CXXXXX"
}

// Response
{
  "title": "Apple iPhone 15 (128GB) - Black",
  "image": "https://m.media-amazon.com/images/I/71xb2xkN5qL._SL1500_.jpg",
  "price": 69999.0,
  "currency": "INR",
  "store": "amazon",
  "url": "https://www.amazon.in/dp/B0CHX1W1XY"
}
```

## 🎨 Design Philosophy

- **Premium Feel**: Vibrant gradients, glassmorphism, smooth animations
- **User-Centric**: Clear feedback, loading states, error messages
- **Performance**: Caching, optimized requests, lazy loading
- **Scalability**: Modular architecture, easy to add new platforms

## 🔒 Important Notes

### Scraping Limitations
- Web scraping can break when sites change their HTML structure
- Some sites may block automated requests
- Caching helps reduce request frequency

### Rate Limiting
- Currently no rate limiting implemented
- Consider adding in production to prevent abuse

## 📝 License

MIT License - feel free to use for your projects!

---

Built with ❤️ using FastAPI + React

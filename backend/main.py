"""FastAPI application for product preview service."""
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import logging
from typing import Dict

from config import settings
from models import PreviewRequest, ProductData, ErrorResponse, Platform
from url_classifier import classify_url
from cache_manager import cache_manager
from extractors import AmazonExtractor, FlipkartExtractor

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Initialize FastAPI app
app = FastAPI(
    title="DealDrop Product Preview API",
    description="Extract product information from e-commerce URLs",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize extractors
extractors = {
    Platform.AMAZON: AmazonExtractor(),
    Platform.FLIPKART: FlipkartExtractor(),
}


@app.get("/")
async def root():
    """Health check endpoint."""
    return {
        "service": "DealDrop Product Preview API",
        "status": "running",
        "version": "1.0.0"
    }


@app.get("/health")
async def health_check():
    """Detailed health check with cache stats."""
    cache_stats = cache_manager.get_stats()
    return {
        "status": "healthy",
        "cache": cache_stats
    }


@app.post("/preview", response_model=ProductData, responses={
    200: {"model": ProductData},
    400: {"model": ErrorResponse},
    500: {"model": ErrorResponse}
})
async def preview_product(request: PreviewRequest) -> ProductData:
    """
    Extract product preview data from an e-commerce URL.
    
    This endpoint:
    1. Classifies the URL to detect the platform
    2. Checks cache for existing data
    3. Scrapes the product page if not cached
    4. Returns normalized product data
    
    Args:
        request: PreviewRequest containing the product URL
        
    Returns:
        ProductData with title, image, price, and store information
        
    Raises:
        HTTPException: If URL is invalid, platform unsupported, or extraction fails
    """
    url = request.url
    
    try:
        # Step 1: Classify URL
        platform = classify_url(url)
        logger.info(f"Classified URL as: {platform.value}")
        
        if platform == Platform.UNKNOWN:
            raise HTTPException(
                status_code=400,
                detail={
                    "error": "Unsupported platform",
                    "detail": "The provided URL is not from a supported e-commerce platform. Currently supported: Amazon, Flipkart"
                }
            )
        
        # Step 2: Check cache
        cached_data = cache_manager.get(url)
        if cached_data:
            logger.info("Returning cached data")
            return cached_data
        
        # Step 3: Get appropriate extractor
        extractor = extractors.get(platform)
        if not extractor:
            raise HTTPException(
                status_code=400,
                detail={
                    "error": "Platform not yet supported",
                    "detail": f"{platform.value} detection works, but extraction is not implemented yet. Coming soon!"
                }
            )
        
        # Step 4: Extract product data
        logger.info(f"Extracting data using {extractor.__class__.__name__}")
        product_data = extractor.extract(url)
        
        # Step 5: Cache the result
        cache_manager.set(url, product_data)
        
        logger.info(f"Successfully extracted: {product_data.title[:50]}...")
        return product_data
        
    except HTTPException:
        # Re-raise HTTP exceptions as-is
        raise
        
    except Exception as e:
        logger.error(f"Extraction failed: {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail={
                "error": "Failed to extract product data",
                "detail": str(e)
            }
        )


@app.post("/cache/clear")
async def clear_cache() -> Dict[str, str]:
    """
    Clear all cached product data.
    
    Returns:
        Success message
    """
    cache_manager.clear()
    return {"message": "Cache cleared successfully"}


@app.exception_handler(Exception)
async def global_exception_handler(request, exc):
    """Global exception handler for unhandled errors."""
    logger.error(f"Unhandled exception: {str(exc)}", exc_info=True)
    return JSONResponse(
        status_code=500,
        content={
            "error": "Internal server error",
            "detail": "An unexpected error occurred"
        }
    )


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
        log_level="info"
    )

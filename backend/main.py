"""FastAPI application for product preview service."""
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import logging
from typing import Dict

from config import settings
from models import PreviewRequest, ProductData, RichProductData, ErrorResponse, Platform
from url_classifier import classify_url
from cache_manager import cache_manager
from extractors import AmazonExtractor, FlipkartExtractor, MyntraExtractor, AjioExtractor, MeeshoExtractor, JioMartExtractor, CromaExtractor, RelianceDigitalExtractor, TataCliqExtractor, NykaaExtractor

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

# Include simple authentication routes
from auth_routes import router as auth_router
app.include_router(auth_router)

# Include affiliate routes
from affiliate_routes import router as affiliate_router
app.include_router(affiliate_router)

# Include compare routes
from compare_routes import router as compare_router
app.include_router(compare_router)

# Include new advanced features routes
from routes.products import router as products_router
app.include_router(products_router)

from routes.watchlist import router as watchlist_router
app.include_router(watchlist_router)

from routes.engagement import router as engagement_router
app.include_router(engagement_router)

from routes.ai import router as ai_router
app.include_router(ai_router)


# Initialize extractors
extractors = {
    Platform.AMAZON: AmazonExtractor(),
    Platform.FLIPKART: FlipkartExtractor(),
    Platform.MYNTRA: MyntraExtractor(),
    Platform.AJIO: AjioExtractor(),
    Platform.MEESHO: MeeshoExtractor(),
    Platform.JIOMART: JioMartExtractor(),
    Platform.CROMA: CromaExtractor(),
    Platform.RELIANCE_DIGITAL: RelianceDigitalExtractor(),
    Platform.TATA_CLIQ: TataCliqExtractor(),
    Platform.NYKAA: NykaaExtractor(),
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
                    "detail": "The URL is not recognized as a product URL from a supported e-commerce platform."
                }
            )
        
        # Step 2: Get appropriate extractor
        extractor = extractors.get(platform)
        if not extractor:
            raise HTTPException(
                status_code=400,
                detail={
                    "error": "Platform not yet supported",
                    "detail": f"{platform.value} detection works, but extraction is not implemented yet. Coming soon!"
                }
            )

        # Step 3: Check cache
        cached_data = cache_manager.get(url)
        if cached_data:
            # Normalize title even for cached data to avoid stale prefixes
            try:
                cached_data.title = extractor.normalize_title(cached_data.title)
                cached_data.image = extractor.normalize_image(cached_data.image)
                cache_manager.set(url, cached_data)
            except Exception:
                pass

            # If cached data looks suspicious for TataCliq, bypass cache and re-fetch
            try:
                if platform == Platform.TATA_CLIQ:
                    price_suspicious = cached_data.price is not None and cached_data.price <= 200
                    image_missing = not cached_data.image
                    if price_suspicious or image_missing:
                        logger.info("Bypassing cache for TataCliq due to suspicious data")
                    else:
                        logger.info("Returning cached data")
                        return cached_data
                else:
                    logger.info("Returning cached data")
                    return cached_data
            except Exception:
                logger.info("Returning cached data")
                return cached_data
        
        # Step 4: Extract product data
        logger.info(f"Extracting data using {extractor.__class__.__name__}")
        product_data = extractor.extract(url)
        try:
            product_data.title = extractor.normalize_title(product_data.title)
            product_data.image = extractor.normalize_image(product_data.image)
        except Exception:
            pass
        
        # Step 5: Cache the result
        cache_manager.set(url, product_data)
        
        # Step 6: Convert to Profit Link (Transient - do not cache affiliate links as original data)
        # This ensures the user gets a monetizeable link
        from services.affiliate_service import AffiliateService
        profit_link = await AffiliateService.generate_profit_link(product_data.url)
        product_data.url = profit_link
        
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

@app.post("/extract", response_model=RichProductData, responses={
    200: {"description": "Rich product data JSON"},
    400: {"model": ErrorResponse},
    500: {"model": ErrorResponse}
})
async def extract_product_rich(request: PreviewRequest):
    """
    Extract comprehensive product data from any supported eCommerce URL.

    Returns a rich JSON object with 40+ fields including:
    - PRICING: original_price, discounted_price, discount_percent, offers, EMI
    - MEDIA: all_images, product_video_url
    - PRODUCT INFO: description, category, subcategory, SKU, color, size, variants
    - RATINGS: average_rating, total_ratings_count, breakdown, top reviews
    - STOCK & DELIVERY: in_stock, stock_left, delivery_estimate, free_delivery
    - SELLER: seller_name, seller_rating, sold_by, fulfilled_by
    - BADGES: badges list, sponsored flag
    - SPECIFICATIONS: full_specifications dict (all spec table key-value pairs)

    If a field cannot be extracted from the page it is returned as null.
    """
    url = request.url

    try:
        # Classify URL
        platform = classify_url(url)

        if platform == Platform.UNKNOWN:
            raise HTTPException(
                status_code=400,
                detail={
                    "error": "Unsupported platform",
                    "detail": "The URL is not recognized as a product URL from a supported e-commerce platform."
                }
            )

        extractor = extractors.get(platform)
        if not extractor:
            raise HTTPException(
                status_code=400,
                detail={
                    "error": "Platform not yet supported",
                    "detail": f"{platform.value} extraction is not implemented yet."
                }
            )

        # Skip rich cache when refresh=true or for Croma (so price/details always reflect latest)
        use_rich_cache = (platform != Platform.CROMA) and not getattr(request, "refresh", False)
        if use_rich_cache:
            rich_cache_key = f"rich::{url}"
            cached_rich = cache_manager.get_rich(rich_cache_key)
            if cached_rich:
                logger.info("Returning cached rich data")
                return cached_rich

        rich_cache_key = f"rich::{url}"

        # Extract rich data
        logger.info(f"Extracting rich data using {extractor.__class__.__name__}")
        rich_data = extractor.extract_rich(url)

        # Apply affiliate link
        try:
            from services.affiliate_service import AffiliateService
            profit_link = await AffiliateService.generate_profit_link(url)
            rich_data.url = profit_link
        except Exception:
            rich_data.url = url

        # Cache result
        cache_manager.set_rich(rich_cache_key, rich_data)

        logger.info(f"Rich extraction complete: {rich_data.title[:50] if rich_data.title else 'N/A'}")
        return rich_data

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Rich extraction failed: {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail={
                "error": "Failed to extract rich product data",
                "detail": str(e)
            }
        )

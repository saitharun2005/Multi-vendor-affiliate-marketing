"""
Products API Routes

Handles product-centric operations:
- Process URLs and create/update products
- Get product details with multi-store comparison
- Get price history
- Merge duplicate products
"""

from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel, Field
from typing import Optional, List, Dict
from datetime import datetime

from services.product_fingerprint import ProductFingerprint, ProductMerger
from services.price_tracker import PriceTracker
from services.link_processor import LinkProcessor
from config import get_supabase_client, settings
from services.external_price_history import resolve_producthistory_url

router = APIRouter(prefix="/api/products", tags=["products"])


# ============================================
# REQUEST/RESPONSE MODELS
# ============================================

class ProcessURLRequest(BaseModel):
    """Request to process a product URL."""
    url: str = Field(..., description="Product URL to process")
    user_id: Optional[str] = Field(None, description="User ID submitting the URL")
    
    class Config:
        json_schema_extra = {
            "example": {
                "url": "https://www.amazon.in/dp/B0CHX1W1XY",
                "user_id": "user123"
            }
        }


class ProductResponse(BaseModel):
    """Product information response."""
    id: str
    title: str
    primary_image: str
    brand: Optional[str]
    category: Optional[str]
    stores: List[Dict]
    best_price: Optional[float]
    best_platform: Optional[str]
    created_at: str


class PriceHistoryResponse(BaseModel):
    """Price history response."""
    product_id: str
    history: List[Dict]
    trend: Dict
    chart_data: List[Dict]


class MergeProductsRequest(BaseModel):
    """Request to merge duplicate products."""
    primary_product_id: str = Field(..., description="ID of product to keep")
    duplicate_product_id: str = Field(..., description="ID of product to merge and remove")


# ============================================
# HELPER FUNCTIONS
# ============================================

async def get_or_create_product(
    title: str,
    image: str,
    platform: str,
    url: str,
    price: Optional[float],
    product_id: Optional[str]
) -> Dict:
    """
    Get existing product or create new one.
    
    Returns product data with ID.
    """
    supabase = get_supabase_client()
    
    # Generate fingerprint
    fingerprint = ProductFingerprint.generate_fingerprint(title, image)
    normalized_title = ProductFingerprint.normalize_title(title)
    
    # Check if product exists
    existing = supabase.table('products').select('*').eq('fingerprint', fingerprint).execute()
    
    if existing.data and len(existing.data) > 0:
        # Product exists
        product = existing.data[0]
    else:
        # Create new product
        brand = ProductFingerprint.extract_brand(title)
        category = ProductFingerprint.extract_category(title, platform)
        
        new_product = {
            'title': title,
            'normalized_title': normalized_title,
            'primary_image': image,
            'brand': brand,
            'category': category,
            'fingerprint': fingerprint
        }
        
        result = supabase.table('products').insert(new_product).execute()
        product = result.data[0]
    
    # Process URL
    url_data = LinkProcessor.process_url(url, platform)
    
    # Add/update product URL
    url_record = {
        'product_id': product['id'],
        'platform': platform,
        'url': url,
        'canonical_url': url_data['canonical_url'],
        'product_identifier': product_id,
        'is_primary': True
    }
    
    # Check if URL already exists
    existing_url = supabase.table('product_urls').select('*').eq('canonical_url', url_data['canonical_url']).execute()
    
    if not existing_url.data:
        supabase.table('product_urls').insert(url_record).execute()
    
    # Add/update product store
    store_record = {
        'product_id': product['id'],
        'platform': platform,
        'current_price': price,
        'currency': 'INR',
        'is_available': True,
        'url': url,
        'last_checked': datetime.utcnow().isoformat()
    }
    
    # Upsert store record
    supabase.table('product_stores').upsert(store_record, on_conflict='product_id,platform').execute()
    
    # Add price history (optional)
    if settings.enable_price_history_db and price:
        history_record = {
            'product_id': product['id'],
            'platform': platform,
            'price': price,
            'currency': 'INR',
            'is_available': True
        }
        supabase.table('price_history').insert(history_record).execute()
    
    return product


# ============================================
# API ENDPOINTS
# ============================================

@router.post("/process", response_model=ProductResponse)
async def process_product_url(request: ProcessURLRequest):
    """
    Process a product URL and create/update product record.
    
    This endpoint:
    1. Validates the URL
    2. Detects platform
    3. Scrapes product data
    4. Checks for duplicates
    5. Creates or updates product
    6. Returns product with all stores
    """
    # Validate URL
    if not LinkProcessor.validate_url(request.url):
        raise HTTPException(status_code=400, detail="Invalid URL format")
    
    # Detect platform
    platform = LinkProcessor.detect_platform_from_url(request.url)
    if not platform:
        raise HTTPException(status_code=400, detail="Unsupported platform")
    
    # Convert mobile URL to desktop if needed
    url = request.url
    if LinkProcessor.is_mobile_url(url):
        url = LinkProcessor.convert_to_desktop_url(url)
    
    # Import extractor dynamically
    try:
        from extractors import get_extractor
        extractor = get_extractor(platform)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to load extractor: {str(e)}")
    
    # Extract product data
    try:
        product_data = extractor.extract(url)
        try:
            product_data.title = extractor.normalize_title(product_data.title)
            product_data.image = extractor.normalize_image(product_data.image)
        except Exception:
            pass
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to extract product data: {str(e)}")

    title = getattr(product_data, 'title', None) or (
        product_data.get('title') if isinstance(product_data, dict) else None
    )
    image = getattr(product_data, 'image', None) or (
        product_data.get('image') if isinstance(product_data, dict) else None
    )
    price = getattr(product_data, 'price', None) if hasattr(product_data, 'price') else (
        product_data.get('price') if isinstance(product_data, dict) else None
    )

    if not title or not image:
        raise HTTPException(status_code=500, detail="Extractor did not return required product fields")
    
    # Extract product ID
    product_id = ProductFingerprint.extract_product_id(url, platform)
    
    # Get or create product
    product = await get_or_create_product(
        title=title,
        image=image,
        platform=platform,
        url=url,
        price=price,
        product_id=product_id
    )
    
    # Get all stores for this product
    supabase = get_supabase_client()
    stores_result = supabase.table('product_stores').select('*').eq('product_id', product['id']).execute()
    stores = stores_result.data or []
    
    # Find best price
    best_store = PriceTracker.get_best_price(stores)
    
    return ProductResponse(
        id=product['id'],
        title=product['title'],
        primary_image=product['primary_image'],
        brand=product.get('brand'),
        category=product.get('category'),
        stores=stores,
        best_price=best_store['current_price'] if best_store else None,
        best_platform=best_store['platform'] if best_store else None,
        created_at=product['created_at']
    )


@router.get("/external-history")
async def get_external_price_history(
    url: str,
    platform: Optional[str] = None,
    title: Optional[str] = None
):
    """
    Resolve external price history (ProductHistory.in) without storing data.
    """
    if not url:
        raise HTTPException(status_code=400, detail="Missing product URL")

    embed_url, search_url = resolve_producthistory_url(
        product_url=url,
        title=title,
        platform=platform
    )

    return {
        "provider": "producthistory.in",
        "embed_url": embed_url,
        "search_url": search_url,
        "resolved": bool(embed_url)
    }


@router.get("/{product_id}", response_model=ProductResponse)
async def get_product(product_id: str):
    """
    Get product details with all stores and current prices.
    """
    supabase = get_supabase_client()
    
    # Get product
    product_result = supabase.table('products').select('*').eq('id', product_id).execute()
    
    if not product_result.data:
        raise HTTPException(status_code=404, detail="Product not found")
    
    product = product_result.data[0]
    
    # Get all stores
    stores_result = supabase.table('product_stores').select('*').eq('product_id', product_id).execute()
    stores = stores_result.data or []
    
    # Find best price
    best_store = PriceTracker.get_best_price(stores)
    
    return ProductResponse(
        id=product['id'],
        title=product['title'],
        primary_image=product['primary_image'],
        brand=product.get('brand'),
        category=product.get('category'),
        stores=stores,
        best_price=best_store['current_price'] if best_store else None,
        best_platform=best_store['platform'] if best_store else None,
        created_at=product['created_at']
    )


@router.get("/{product_id}/history", response_model=PriceHistoryResponse)
async def get_price_history(product_id: str, days: int = 30):
    """
    Get price history and trend analysis for a product.
    """
    supabase = get_supabase_client()
    
    # Get price history
    history_result = supabase.table('price_history')\
        .select('*')\
        .eq('product_id', product_id)\
        .order('recorded_at', desc=True)\
        .execute()
    
    history = history_result.data or []
    
    if not history:
        raise HTTPException(status_code=404, detail="No price history found")
    
    # Calculate trend
    trend = PriceTracker.calculate_price_trend(history, days)
    
    # Format for chart
    chart_data = PriceTracker.format_price_history_for_chart(history, days)
    
    return PriceHistoryResponse(
        product_id=product_id,
        history=history,
        trend=trend,
        chart_data=chart_data
    )


@router.get("/{product_id}/deals")
async def get_product_deals(product_id: str):
    """
    Get all deals associated with a product.
    """
    supabase = get_supabase_client()
    
    deals_result = supabase.table('deals')\
        .select('*')\
        .eq('product_id', product_id)\
        .order('created_at', desc=True)\
        .execute()
    
    return {
        'product_id': product_id,
        'deals': deals_result.data or []
    }


@router.post("/merge")
async def merge_products(request: MergeProductsRequest):
    """
    Merge duplicate products (admin only).
    
    This will:
    1. Merge product data
    2. Move all URLs to primary product
    3. Move all stores to primary product
    4. Update all deals to point to primary product
    5. Delete duplicate product
    """
    supabase = get_supabase_client()
    
    # Get both products
    primary_result = supabase.table('products').select('*').eq('id', request.primary_product_id).execute()
    duplicate_result = supabase.table('products').select('*').eq('id', request.duplicate_product_id).execute()
    
    if not primary_result.data or not duplicate_result.data:
        raise HTTPException(status_code=404, detail="One or both products not found")
    
    primary = primary_result.data[0]
    duplicate = duplicate_result.data[0]
    
    # Merge product data
    merged_data = ProductMerger.merge_products(primary, duplicate)
    
    # Update primary product
    supabase.table('products').update(merged_data).eq('id', request.primary_product_id).execute()
    
    # Move URLs
    supabase.table('product_urls').update({'product_id': request.primary_product_id})\
        .eq('product_id', request.duplicate_product_id).execute()
    
    # Move stores (handle conflicts)
    duplicate_stores = supabase.table('product_stores').select('*').eq('product_id', request.duplicate_product_id).execute()
    for store in duplicate_stores.data or []:
        # Check if primary already has this platform
        existing = supabase.table('product_stores')\
            .select('*')\
            .eq('product_id', request.primary_product_id)\
            .eq('platform', store['platform'])\
            .execute()
        
        if not existing.data:
            # Move store
            supabase.table('product_stores').update({'product_id': request.primary_product_id})\
                .eq('id', store['id']).execute()
    
    # Move price history
    supabase.table('price_history').update({'product_id': request.primary_product_id})\
        .eq('product_id', request.duplicate_product_id).execute()
    
    # Update deals
    supabase.table('deals').update({'product_id': request.primary_product_id})\
        .eq('product_id', request.duplicate_product_id).execute()
    
    # Delete duplicate product
    supabase.table('products').delete().eq('id', request.duplicate_product_id).execute()
    
    return {
        'success': True,
        'message': 'Products merged successfully',
        'primary_product_id': request.primary_product_id
    }


@router.get("/search")
async def search_products(
    query: str,
    category: Optional[str] = None,
    brand: Optional[str] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    limit: int = 20
):
    """
    Search products with filters.
    """
    supabase = get_supabase_client()
    
    # Build query
    query_builder = supabase.table('products').select('*, product_stores(*)')
    
    # Text search on normalized title
    if query:
        query_builder = query_builder.ilike('normalized_title', f'%{query.lower()}%')
    
    # Category filter
    if category:
        query_builder = query_builder.eq('category', category)
    
    # Brand filter
    if brand:
        query_builder = query_builder.eq('brand', brand)
    
    # Execute query
    result = query_builder.limit(limit).execute()
    
    products = result.data or []
    
    # Filter by price if specified
    if min_price is not None or max_price is not None:
        filtered_products = []
        for product in products:
            stores = product.get('product_stores', [])
            if stores:
                best_store = PriceTracker.get_best_price(stores)
                if best_store:
                    price = best_store['current_price']
                    if (min_price is None or price >= min_price) and \
                       (max_price is None or price <= max_price):
                        filtered_products.append(product)
        products = filtered_products
    
    return {
        'query': query,
        'filters': {
            'category': category,
            'brand': brand,
            'min_price': min_price,
            'max_price': max_price
        },
        'results': products,
        'count': len(products)
    }

"""
Watchlist & Price Alerts API Routes

Handles:
- Watchlist management (add/remove products)
- Price alerts creation and management
- Alert triggering logic
"""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime

from services.price_tracker import PriceAlertManager
from config import get_supabase_client

router = APIRouter(prefix="/api/watchlist", tags=["watchlist"])


# ============================================
# REQUEST/RESPONSE MODELS
# ============================================

class AddToWatchlistRequest(BaseModel):
    """Request to add product to watchlist."""
    user_id: str = Field(..., description="User ID")
    product_id: str = Field(..., description="Product ID to watch")


class CreateAlertRequest(BaseModel):
    """Request to create price alert."""
    user_id: str = Field(..., description="User ID")
    product_id: str = Field(..., description="Product ID")
    target_price: float = Field(..., description="Target price for alert")
    platform: Optional[str] = Field('any', description="Specific platform or 'any'")


# ============================================
# WATCHLIST ENDPOINTS
# ============================================

@router.post("/add")
async def add_to_watchlist(request: AddToWatchlistRequest):
    """Add a product to user's watchlist."""
    supabase = get_supabase_client()
    
    # Check if product exists
    product = supabase.table('products').select('*').eq('id', request.product_id).execute()
    if not product.data:
        raise HTTPException(status_code=404, detail="Product not found")
    
    # Add to watchlist (will fail if already exists due to unique constraint)
    try:
        result = supabase.table('user_watchlist').insert({
            'user_id': request.user_id,
            'product_id': request.product_id
        }).execute()
        
        return {
            'success': True,
            'message': 'Product added to watchlist',
            'watchlist_item': result.data[0]
        }
    except Exception as e:
        if 'duplicate' in str(e).lower():
            raise HTTPException(status_code=400, detail="Product already in watchlist")
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/{product_id}")
async def remove_from_watchlist(product_id: str, user_id: str):
    """Remove a product from user's watchlist."""
    supabase = get_supabase_client()
    
    result = supabase.table('user_watchlist')\
        .delete()\
        .eq('user_id', user_id)\
        .eq('product_id', product_id)\
        .execute()
    
    return {
        'success': True,
        'message': 'Product removed from watchlist'
    }


@router.get("")
async def get_watchlist(user_id: str):
    """Get user's watchlist with current prices."""
    supabase = get_supabase_client()
    
    # Get watchlist with product details
    result = supabase.table('user_watchlist')\
        .select('*, products(*, product_stores(*))')\
        .eq('user_id', user_id)\
        .order('added_at', desc=True)\
        .execute()
    
    watchlist = result.data or []
    
    # Enhance with price information
    enhanced_watchlist = []
    for item in watchlist:
        product = item.get('products', {})
        stores = product.get('product_stores', [])
        
        # Get best price
        from services.price_tracker import PriceTracker
        best_store = PriceTracker.get_best_price(stores)
        
        enhanced_item = {
            'id': item['id'],
            'product_id': item['product_id'],
            'added_at': item['added_at'],
            'product': {
                'id': product.get('id'),
                'title': product.get('title'),
                'primary_image': product.get('primary_image'),
                'brand': product.get('brand'),
                'category': product.get('category')
            },
            'current_price': best_store['current_price'] if best_store else None,
            'best_platform': best_store['platform'] if best_store else None,
            'available_stores': len([s for s in stores if s.get('is_available')])
        }
        enhanced_watchlist.append(enhanced_item)
    
    return {
        'user_id': user_id,
        'watchlist': enhanced_watchlist,
        'count': len(enhanced_watchlist)
    }


# ============================================
# PRICE ALERTS ENDPOINTS
# ============================================

@router.post("/alerts")
async def create_price_alert(request: CreateAlertRequest):
    """Create a price alert for a product."""
    supabase = get_supabase_client()
    
    # Check if product exists
    product = supabase.table('products').select('*').eq('id', request.product_id).execute()
    if not product.data:
        raise HTTPException(status_code=404, detail="Product not found")
    
    # Create alert
    try:
        result = supabase.table('price_alerts').insert({
            'user_id': request.user_id,
            'product_id': request.product_id,
            'platform': request.platform,
            'target_price': request.target_price,
            'is_active': True
        }).execute()
        
        return {
            'success': True,
            'message': 'Price alert created',
            'alert': result.data[0]
        }
    except Exception as e:
        if 'duplicate' in str(e).lower():
            raise HTTPException(status_code=400, detail="Alert already exists for this product and platform")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/alerts")
async def get_price_alerts(user_id: str, active_only: bool = True):
    """Get user's price alerts."""
    supabase = get_supabase_client()
    
    query = supabase.table('price_alerts')\
        .select('*, products(*)') \
        .eq('user_id', user_id)
    
    if active_only:
        query = query.eq('is_active', True)
    
    result = query.order('created_at', desc=True).execute()
    
    return {
        'user_id': user_id,
        'alerts': result.data or [],
        'count': len(result.data or [])
    }


@router.patch("/alerts/{alert_id}")
async def update_price_alert(
    alert_id: str,
    target_price: Optional[float] = None,
    is_active: Optional[bool] = None
):
    """Update a price alert."""
    supabase = get_supabase_client()
    
    update_data = {}
    if target_price is not None:
        update_data['target_price'] = target_price
    if is_active is not None:
        update_data['is_active'] = is_active
    
    if not update_data:
        raise HTTPException(status_code=400, detail="No update data provided")
    
    result = supabase.table('price_alerts')\
        .update(update_data)\
        .eq('id', alert_id)\
        .execute()
    
    return {
        'success': True,
        'message': 'Alert updated',
        'alert': result.data[0] if result.data else None
    }


@router.delete("/alerts/{alert_id}")
async def delete_price_alert(alert_id: str):
    """Delete a price alert."""
    supabase = get_supabase_client()
    
    supabase.table('price_alerts').delete().eq('id', alert_id).execute()
    
    return {
        'success': True,
        'message': 'Alert deleted'
    }

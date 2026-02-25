"""
Engagement API Routes

Handles:
- Deal likes, saves, shares
- Engagement tracking
- Quality score updates
"""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime

from config import get_supabase_client

router = APIRouter(prefix="/api/engagement", tags=["engagement"])


# ============================================
# REQUEST MODELS
# ============================================

class LikeDealRequest(BaseModel):
    """Request to like/unlike a deal."""
    user_id: str = Field(..., description="User ID")
    deal_id: str = Field(..., description="Deal ID")


class SaveDealRequest(BaseModel):
    """Request to save/unsave a deal."""
    user_id: str = Field(..., description="User ID")
    deal_id: str = Field(..., description="Deal ID")


class ShareDealRequest(BaseModel):
    """Request to track deal share."""
    deal_id: str = Field(..., description="Deal ID")
    user_id: Optional[str] = Field(None, description="User ID (optional)")
    platform: str = Field(..., description="Share platform")


# ============================================
# LIKE ENDPOINTS
# ============================================

@router.post("/like")
async def like_deal(request: LikeDealRequest):
    """Like a deal."""
    supabase = get_supabase_client()
    
    # Check if deal exists
    deal = supabase.table('deals').select('*').eq('id', request.deal_id).execute()
    if not deal.data:
        raise HTTPException(status_code=404, detail="Deal not found")
    
    # Add like (trigger will update counts)
    try:
        result = supabase.table('deal_likes').insert({
            'deal_id': request.deal_id,
            'user_id': request.user_id
        }).execute()
        
        return {
            'success': True,
            'message': 'Deal liked',
            'liked': True
        }
    except Exception as e:
        if 'duplicate' in str(e).lower():
            raise HTTPException(status_code=400, detail="Deal already liked")
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/like")
async def unlike_deal(deal_id: str, user_id: str):
    """Unlike a deal."""
    supabase = get_supabase_client()
    
    # Remove like (trigger will update counts)
    supabase.table('deal_likes')\
        .delete()\
        .eq('deal_id', deal_id)\
        .eq('user_id', user_id)\
        .execute()
    
    return {
        'success': True,
        'message': 'Deal unliked',
        'liked': False
    }


# ============================================
# SAVE ENDPOINTS
# ============================================

@router.post("/save")
async def save_deal(request: SaveDealRequest):
    """Save a deal for later."""
    supabase = get_supabase_client()
    
    # Check if deal exists
    deal = supabase.table('deals').select('*').eq('id', request.deal_id).execute()
    if not deal.data:
        raise HTTPException(status_code=404, detail="Deal not found")
    
    # Add save (trigger will update counts)
    try:
        result = supabase.table('deal_saves').insert({
            'deal_id': request.deal_id,
            'user_id': request.user_id
        }).execute()
        
        return {
            'success': True,
            'message': 'Deal saved',
            'saved': True
        }
    except Exception as e:
        if 'duplicate' in str(e).lower():
            raise HTTPException(status_code=400, detail="Deal already saved")
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/save")
async def unsave_deal(deal_id: str, user_id: str):
    """Remove deal from saved."""
    supabase = get_supabase_client()
    
    # Remove save (trigger will update counts)
    supabase.table('deal_saves')\
        .delete()\
        .eq('deal_id', deal_id)\
        .eq('user_id', user_id)\
        .execute()
    
    return {
        'success': True,
        'message': 'Deal unsaved',
        'saved': False
    }


@router.get("/saved")
async def get_saved_deals(user_id: str):
    """Get user's saved deals."""
    supabase = get_supabase_client()
    
    result = supabase.table('deal_saves')\
        .select('*, deals(*)')\
        .eq('user_id', user_id)\
        .order('created_at', desc=True)\
        .execute()
    
    saved_deals = [item['deals'] for item in (result.data or []) if item.get('deals')]
    
    return {
        'user_id': user_id,
        'saved_deals': saved_deals,
        'count': len(saved_deals)
    }


# ============================================
# SHARE ENDPOINTS
# ============================================

@router.post("/share")
async def share_deal(request: ShareDealRequest):
    """Track a deal share."""
    supabase = get_supabase_client()
    
    # Check if deal exists
    deal = supabase.table('deals').select('*').eq('id', request.deal_id).execute()
    if not deal.data:
        raise HTTPException(status_code=404, detail="Deal not found")
    
    # Track share (trigger will update counts)
    result = supabase.table('deal_shares').insert({
        'deal_id': request.deal_id,
        'user_id': request.user_id,
        'platform': request.platform
    }).execute()
    
    return {
        'success': True,
        'message': 'Share tracked',
        'share_id': result.data[0]['id'] if result.data else None
    }


# ============================================
# ENGAGEMENT STATUS ENDPOINTS
# ============================================

@router.get("/status/{deal_id}")
async def get_engagement_status(deal_id: str, user_id: Optional[str] = None):
    """Get engagement status for a deal."""
    supabase = get_supabase_client()
    
    # Get deal with counts
    deal = supabase.table('deals').select('*').eq('id', deal_id).execute()
    if not deal.data:
        raise HTTPException(status_code=404, detail="Deal not found")
    
    deal_data = deal.data[0]
    
    status = {
        'deal_id': deal_id,
        'likes_count': deal_data.get('likes_count', 0),
        'saves_count': deal_data.get('saves_count', 0),
        'shares_count': deal_data.get('shares_count', 0),
        'engagement_count': deal_data.get('engagement_count', 0),
        'quality_score': deal_data.get('quality_score', 0)
    }
    
    # If user_id provided, check if user has liked/saved
    if user_id:
        like = supabase.table('deal_likes')\
            .select('id')\
            .eq('deal_id', deal_id)\
            .eq('user_id', user_id)\
            .execute()
        
        save = supabase.table('deal_saves')\
            .select('id')\
            .eq('deal_id', deal_id)\
            .eq('user_id', user_id)\
            .execute()
        
        status['is_liked'] = len(like.data or []) > 0
        status['is_saved'] = len(save.data or []) > 0
    
    return status

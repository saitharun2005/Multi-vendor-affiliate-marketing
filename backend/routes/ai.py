"""
AI API Routes

Exposes AI-powered features:
- Text-to-product analysis
- Smart shopping chat
"""

from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any

from services.ai_service import AIService
from config import get_supabase_client

router = APIRouter(prefix="/api/ai", tags=["ai"])

# ============================================
# MODELS
# ============================================

class AnalyzeTextRequest(BaseModel):
    text: str = Field(..., description="Long paragraph product description")

class AIChatRequest(BaseModel):
    query: str = Field(..., description="User question or search query")
    brand: Optional[str] = None
    category: Optional[str] = None
    min_price: Optional[float] = None
    max_price: Optional[float] = None

# ============================================
# ROUTES
# ============================================

@router.post("/analyze")
async def analyze_product_text(request: AnalyzeTextRequest):
    """
    Extract structured product data from a text paragraph.
    """
    if not request.text:
        raise HTTPException(status_code=400, detail="Text is required")
    
    extracted = await AIService.parse_product_text(request.text)
    return {
        "success": True,
        "data": extracted
    }

@router.post("/chat")
async def ai_chat(request: AIChatRequest):
    """
    Smart chat that searches Dealdrop database for matching products.
    """
    supabase = get_supabase_client()
    
    # 1. Start with base query builder
    query_builder = supabase.table('products').select('*, product_stores(*)')
    
    # 2. Apply filters if provided by AI or user selection
    if request.category:
        query_builder = query_builder.eq('category', request.category.lower())
    
    if request.brand:
        query_builder = query_builder.ilike('brand', f"%{request.brand}%")
    
    # Text search on query
    if request.query and len(request.query) > 2:
        query_builder = query_builder.ilike('normalized_title', f"%{request.query.lower()}%")
    
    # Execute search
    result = query_builder.limit(5).execute()
    products = result.data or []
    
    # 3. Filter by price if needed (offline after join if necessary, or simple range)
    filtered_products = []
    for p in products:
        best_price = None
        stores = p.get('product_stores', [])
        if stores:
            prices = [s['current_price'] for s in stores if s['current_price'] is not None]
            if prices:
                best_price = min(prices)
        
        p['best_price'] = best_price
        
        # Apply price filters
        if request.min_price and (best_price is None or best_price < request.min_price):
            continue
        if request.max_price and (best_price is None or best_price > request.max_price):
            continue
            
        filtered_products.append(p)

    # 4. Get response from Grok with this context
    # Prepare concise context for AI
    ai_context = []
    deal_results = []
    
    for p in filtered_products:
        # Map to Deal model format for frontend
        deal = {
            "id": p['id'],
            "title": p['title'],
            "price": str(p['best_price']) if p['best_price'] else "Price N/A",
            "profit_link": p.get('product_stores', [{}])[0].get('url', ''), # Fallback to first store URL
            "image_url": p.get('primary_image', ''),
            "platform": p.get('product_stores', [{}])[0].get('platform', 'other'),
            "is_premium": False
        }
        deal_results.append(deal)
        
        if len(ai_context) < 3:
            ai_context.append({
                "title": p['title'],
                "price": deal['price'],
                "brand": p.get('brand'),
                "category": p.get('category')
            })

    response_text = await AIService.chat_with_context(request.query, ai_context)
    
    return {
        "success": True,
        "response": response_text,
        "products": deal_results
    }

@router.post("/analyze-and-search")
async def analyze_and_search(request: AnalyzeTextRequest):
    """
    Convenience endpoint: 1) Analyze text -> 2) Search products
    """
    # 1. Analyze
    extracted = await AIService.parse_product_text(request.text)
    
    # 2. Search using extracted fields
    chat_request = AIChatRequest(
        query=extracted.get("product_name") or "",
        brand=extracted.get("brand"),
        category=extracted.get("categories")[0] if extracted.get("categories") else None,
        min_price=extracted.get("min_price"),
        max_price=extracted.get("max_price")
    )
    
    return await ai_chat(chat_request)

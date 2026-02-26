"""AI API Routes."""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from typing import Optional, List

from services.ai_service import AIService
from services.ai_shopping_service import AIShoppingService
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
    limit: int = Field(default=8, ge=1, le=20)
    strict_filters: bool = False
    allow_web_fallback: bool = True


class ChatOptionsResponse(BaseModel):
    categories: List[str]
    brands: List[str]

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
    Filter-first smart shopping chat:
    1) Search database
    2) Relax filters if needed
    3) Fallback to web search
    """
    supabase = get_supabase_client()
    return await AIShoppingService.run_chat(supabase, request.model_dump())


@router.get("/options", response_model=ChatOptionsResponse)
async def get_chat_options():
    """
    Return available category/brand options for filter UIs.
    """
    supabase = get_supabase_client()
    return AIShoppingService.get_chat_options(supabase)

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
        max_price=extracted.get("max_price"),
    )

    return await ai_chat(chat_request)

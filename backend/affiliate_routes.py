from fastapi import APIRouter
from pydantic import BaseModel
import logging
from typing import Optional

router = APIRouter(prefix="/api/affiliate", tags=["affiliate"])
logger = logging.getLogger(__name__)

class AffiliateRequest(BaseModel):
    url: str

class AffiliateResponse(BaseModel):
    original_url: str
    profit_link: str
    source: str  # 'amazon', 'cuelinks', 'original'
    reason: Optional[str] = None

@router.post("/generate", response_model=AffiliateResponse)
async def generate_affiliates(request: AffiliateRequest):
    """
    Generate an affiliate link from a product URL.
    """
    from services.affiliate_service import AffiliateService
    
    result = await AffiliateService.generate_profit_link_with_meta(request.url)
    return AffiliateResponse(
        original_url=request.url,
        profit_link=result.get("profit_link") or request.url,
        source=result.get("source") or "original",
        reason=result.get("reason"),
    )

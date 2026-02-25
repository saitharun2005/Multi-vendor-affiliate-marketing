"""Pydantic models for request/response validation."""
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from enum import Enum


class Platform(str, Enum):
    """Supported e-commerce platforms."""
    AMAZON = "amazon"
    FLIPKART = "flipkart"
    MYNTRA = "myntra"
    AJIO = "ajio"
    MEESHO = "meesho"
    JIOMART = "jiomart"
    CROMA = "croma"
    RELIANCE_DIGITAL = "reliancedigital"
    TATA_CLIQ = "tatacliq"
    NYKAA = "nykaa"
    UNKNOWN = "unknown"


class PreviewRequest(BaseModel):
    """Request model for product preview."""
    url: str = Field(..., description="Product URL to preview")
    refresh: Optional[bool] = Field(default=False, description="If true, bypass cache and re-extract")

    class Config:
        json_schema_extra = {
            "example": {
                "url": "https://www.amazon.in/dp/B0CXXXXX"
            }
        }


class ProductData(BaseModel):
    """Normalized product data response (basic preview)."""
    title: str = Field(..., description="Product title")
    image: str = Field(..., description="Product image URL")
    price: Optional[float] = Field(None, description="Product price in INR")
    currency: str = Field(default="INR", description="Currency code")
    store: Platform = Field(..., description="E-commerce platform")
    url: str = Field(..., description="Original product URL")

    class Config:
        json_schema_extra = {
            "example": {
                "title": "Apple iPhone 15 (128GB) - Black",
                "image": "https://m.media-amazon.com/images/I/71xb2xkN5qL._SL1500_.jpg",
                "price": 69999.0,
                "currency": "INR",
                "store": "amazon",
                "url": "https://www.amazon.in/dp/B0CHX1W1XY"
            }
        }


class RichProductData(BaseModel):
    """Comprehensive product data with all extractable fields.

    All fields default to None — if a field cannot be extracted from the page,
    it is returned as null rather than raising an error.
    """

    # ── Identity ──────────────────────────────────────────────────────────────
    title: Optional[str] = None
    brand: Optional[str] = None
    store: Optional[str] = None
    url: Optional[str] = None

    # ── Pricing ───────────────────────────────────────────────────────────────
    original_price: Optional[float] = None          # MRP / strikethrough price
    discounted_price: Optional[float] = None        # Current selling price
    discount_percent: Optional[float] = None
    discount_amount: Optional[float] = None
    offer_label: Optional[str] = None               # e.g. "Bank Offer"
    all_offers: Optional[List[str]] = None          # All offer / coupon text
    emi_options: Optional[str] = None               # e.g. "EMI from ₹999/mo"

    # ── Media ─────────────────────────────────────────────────────────────────
    image: Optional[str] = None                     # Primary image URL
    all_images: Optional[List[str]] = None          # All product image URLs
    product_video_url: Optional[str] = None

    # ── Product Info ──────────────────────────────────────────────────────────
    short_description: Optional[str] = None
    long_description: Optional[str] = None          # Full about / bullet points
    category: Optional[str] = None
    subcategory: Optional[str] = None
    sub_subcategory: Optional[str] = None
    tags: Optional[List[str]] = None
    product_id: Optional[str] = None               # ASIN / SKU / FSN / Model No.
    color: Optional[str] = None
    size: Optional[str] = None                     # Currently selected size / storage
    all_variants: Optional[List[Dict[str, Any]]] = None  # [{name, value, price}, …]

    # ── Ratings & Reviews ─────────────────────────────────────────────────────
    average_rating: Optional[float] = None
    total_ratings_count: Optional[int] = None
    total_reviews_count: Optional[int] = None
    rating_breakdown: Optional[Dict[str, float]] = None  # {"5": 72.0, "4": 15.0 …}
    top_positive_review: Optional[Dict[str, str]] = None  # {title, body}
    top_critical_review: Optional[Dict[str, str]] = None  # {title, body}

    # ── Stock & Delivery ──────────────────────────────────────────────────────
    in_stock: Optional[bool] = None
    stock_left: Optional[str] = None               # e.g. "Only 3 left"
    delivery_estimate: Optional[str] = None
    free_delivery: Optional[bool] = None
    delivery_charge: Optional[float] = None
    pincode_based_delivery: Optional[bool] = None

    # ── Seller Info ───────────────────────────────────────────────────────────
    seller_name: Optional[str] = None
    seller_rating: Optional[str] = None
    sold_by: Optional[str] = None
    fulfilled_by: Optional[str] = None

    # ── Badges & Labels ───────────────────────────────────────────────────────
    badges: Optional[List[str]] = None
    sponsored: Optional[bool] = None

    # ── Specifications ────────────────────────────────────────────────────────
    full_specifications: Optional[Dict[str, Any]] = None  # All spec key-value pairs

    class Config:
        json_schema_extra = {
            "example": {
                "title": "Apple iPhone 15 (128GB) - Black",
                "brand": "Apple",
                "store": "amazon",
                "original_price": 79900.0,
                "discounted_price": 69999.0,
                "discount_percent": 12.39,
                "average_rating": 4.5,
                "in_stock": True,
                "full_specifications": {"RAM": "6 GB", "Storage": "128 GB"}
            }
        }


class ErrorResponse(BaseModel):
    """Error response model."""
    error: str = Field(..., description="Error message")
    detail: Optional[str] = Field(None, description="Detailed error information")

    class Config:
        json_schema_extra = {
            "example": {
                "error": "Failed to extract product data",
                "detail": "Product page not found or unavailable"
            }
        }

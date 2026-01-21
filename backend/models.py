"""Pydantic models for request/response validation."""
from pydantic import BaseModel, HttpUrl, Field
from typing import Optional
from enum import Enum


class Platform(str, Enum):
    """Supported e-commerce platforms."""
    AMAZON = "amazon"
    FLIPKART = "flipkart"
    MYNTRA = "myntra"
    AJIO = "ajio"
    MEESHO = "meesho"
    UNKNOWN = "unknown"


class PreviewRequest(BaseModel):
    """Request model for product preview."""
    url: str = Field(..., description="Product URL to preview")
    
    class Config:
        json_schema_extra = {
            "example": {
                "url": "https://www.amazon.in/dp/B0CXXXXX"
            }
        }


class ProductData(BaseModel):
    """Normalized product data response."""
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

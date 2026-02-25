"""Configuration management for the backend."""
from pydantic_settings import BaseSettings
from typing import List


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""
    
    # Supabase
    supabase_url: str
    supabase_key: str
    
    # Brevo Email Service (formerly Sendinblue)
    brevo_api_key: str = ""
    otp_expiry_minutes: int = 10
    
    # xAI Grok (Legacy)
    grok_api_key: str = ""
    
    # Google Gemini
    google_api_key: str = ""
    
    # Cache
    cache_ttl: int = 21600  # 6 hours in seconds
    cache_maxsize: int = 1000

    # Price history persistence
    enable_price_history_db: bool = False
    
    # CORS
    cors_origins: str = "http://localhost:5173"
    
    # User Agent for scraping
    user_agent: str = (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
        "(KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
    )
    
    class Config:
        env_file = ".env"
        case_sensitive = False
        extra = "ignore"
    
    @property
    def cors_origins_list(self) -> List[str]:
        """Parse CORS origins from comma-separated string."""
        return [origin.strip() for origin in self.cors_origins.split(",")]


# Global settings instance
settings = Settings()


# Supabase client helper
def get_supabase_client():
    """Get Supabase client instance."""
    try:
        from supabase import create_client, Client
        return create_client(settings.supabase_url, settings.supabase_key)
    except ImportError:
        raise ImportError("supabase-py is not installed. Install with: pip install supabase")


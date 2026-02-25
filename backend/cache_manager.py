"""Caching layer to prevent excessive scraping and blocking using Persistent SQLite."""
import sqlite3
import hashlib
import time
import json
import logging
import os
from contextlib import contextmanager
from typing import Optional, Union
from models import ProductData, RichProductData, Platform
from config import settings

logger = logging.getLogger(__name__)

DB_PATH = "cache.db"

class SQLiteCacheManager:
    """Manages persistent caching for product data using SQLite."""
    
    def __init__(self, db_path: str = DB_PATH):
        """Initialize cache database."""
        self.db_path = db_path
        self._init_db()

    @contextmanager
    def _get_conn(self):
        """Yields a database connection."""
        conn = sqlite3.connect(self.db_path)
        conn.row_factory = sqlite3.Row
        try:
            yield conn
        finally:
            conn.close()

    def _init_db(self):
        """Create cache table if not exists."""
        with self._get_conn() as conn:
            conn.execute("""
                CREATE TABLE IF NOT EXISTS product_cache (
                    key TEXT PRIMARY KEY,
                    url TEXT NOT NULL,
                    title TEXT,
                    price REAL,
                    image TEXT,
                    currency TEXT,
                    store TEXT,
                    timestamp REAL,
                    metadata TEXT
                )
            """)
            conn.commit()

    @staticmethod
    def _generate_key(url: str) -> str:
        """Generate a stable cache key from URL."""
        # Simple normalization: remove trailing slash, lowercase scheme/host
        return hashlib.sha256(url.strip().encode()).hexdigest()

    @staticmethod
    def _model_to_dict(data: Union[ProductData, RichProductData, dict]) -> dict:
        """Serialize pydantic model/dict to a plain dict."""
        if isinstance(data, dict):
            return data
        if hasattr(data, "model_dump"):
            return data.model_dump()
        if hasattr(data, "dict"):
            return data.dict()
        return {}

    def get(self, url: str) -> Optional[ProductData]:
        """
        Retrieve cached product data for a URL if not expired.
        """
        key = self._generate_key(url)
        
        try:
            with self._get_conn() as conn:
                cursor = conn.execute(
                    "SELECT * FROM product_cache WHERE key = ?", 
                    (key,)
                )
                row = cursor.fetchone()
                
                if row:
                    # Check TTL
                    age = time.time() - row['timestamp']
                    if age < settings.cache_ttl:
                        # Treat incomplete entries as cache misses (avoid sticky bad data)
                        try:
                            store_val = row['store']
                            is_incomplete_sensitive = store_val in {
                                Platform.MEESHO.value,
                                Platform.JIOMART.value,
                                Platform.MYNTRA.value,
                                Platform.CROMA.value,
                                Platform.TATA_CLIQ.value,
                            }
                        except Exception:
                            is_incomplete_sensitive = False

                        if is_incomplete_sensitive and (not row['image'] or row['price'] is None):
                            logger.info(f"Persistent Cache STALE (incomplete) for URL: {url}")
                            return None

                        logger.info(f"Persistent Cache HIT for URL: {url} (Age: {int(age)}s)")
                        
                        try:
                            return ProductData(
                                title=row['title'],
                                price=row['price'],
                                image=row['image'],
                                currency=row['currency'],
                                store=Platform(row['store']),
                                url=row['url']
                            )
                        except Exception as e:
                            logger.warning(f"Failed to deserialize cache row: {e}")
                            return None
                    else:
                        logger.info(f"Persistent Cache EXPIRED for URL: {url}")
                else:
                    logger.info(f"Persistent Cache MISS for URL: {url}")
        except sqlite3.OperationalError as e:
            if "no such table" in str(e):
                logger.warning("Cache table missing during GET. Re-initializing...")
                self._init_db()
                return self.get(url)  # Retry once
            logger.error(f"Cache GET error: {e}")
            return None
                
        return None

    def get_rich(self, url: str) -> Optional[RichProductData]:
        """
        Retrieve cached rich product data for a URL if not expired.
        """
        key = self._generate_key(url)

        try:
            with self._get_conn() as conn:
                cursor = conn.execute(
                    "SELECT * FROM product_cache WHERE key = ?",
                    (key,)
                )
                row = cursor.fetchone()

                if row:
                    age = time.time() - row['timestamp']
                    if age >= settings.cache_ttl:
                        logger.info(f"Persistent Rich Cache EXPIRED for URL: {url}")
                        return None

                    metadata_raw = row['metadata'] or "{}"
                    try:
                        metadata = json.loads(metadata_raw)
                    except json.JSONDecodeError:
                        metadata = {}

                    payload = metadata.get("rich_payload")
                    if isinstance(payload, dict):
                        try:
                            logger.info(f"Persistent Rich Cache HIT for URL: {url} (Age: {int(age)}s)")
                            return RichProductData(**payload)
                        except Exception as e:
                            logger.warning(f"Failed to deserialize rich cache row: {e}")
                            return None

                    # Backward compatibility fallback: infer minimal rich shape from legacy columns
                    if metadata.get("cache_type") == "rich":
                        logger.info(f"Persistent Rich Cache HIT (legacy) for URL: {url} (Age: {int(age)}s)")
                        return RichProductData(
                            title=row['title'],
                            image=row['image'],
                            discounted_price=row['price'],
                            store=row['store'],
                            url=row['url']
                        )

                    logger.info(f"Persistent Rich Cache MISS for URL: {url}")
        except sqlite3.OperationalError as e:
            if "no such table" in str(e):
                logger.warning("Cache table missing during rich GET. Re-initializing...")
                self._init_db()
                return self.get_rich(url)  # Retry once
            logger.error(f"Rich cache GET error: {e}")
            return None

        return None
    
    def set(self, url: str, data: ProductData) -> None:
        """Store product data in persistent cache."""
        if isinstance(data, RichProductData):
            self.set_rich(url, data)
            return

        key = self._generate_key(url)
        
        try:
            with self._get_conn() as conn:
                conn.execute("""
                    INSERT OR REPLACE INTO product_cache 
                    (key, url, title, price, image, currency, store, timestamp, metadata)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, (
                    key,
                    data.url,
                    data.title,
                    data.price,
                    data.image,
                    data.currency,
                    data.store.value,
                    time.time(),
                    json.dumps({"cache_type": "product"})
                ))
                conn.commit()
                logger.info(f"Persisted data for URL: {url}")
        except sqlite3.OperationalError as e:
            if "no such table" in str(e):
                logger.warning("Cache table missing during SET. Re-initializing...")
                self._init_db()
                self.set(url, data) # Retry once
            else:
                logger.error(f"Cache SET error: {e}")

    def set_rich(self, url: str, data: RichProductData) -> None:
        """Store rich product data in persistent cache."""
        key = self._generate_key(url)

        try:
            payload = self._model_to_dict(data)
            metadata = {
                "cache_type": "rich",
                "rich_payload": payload
            }

            with self._get_conn() as conn:
                conn.execute("""
                    INSERT OR REPLACE INTO product_cache 
                    (key, url, title, price, image, currency, store, timestamp, metadata)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, (
                    key,
                    url,
                    data.title,
                    data.discounted_price,
                    data.image,
                    "INR",
                    data.store or "",
                    time.time(),
                    json.dumps(metadata)
                ))
                conn.commit()
                logger.info(f"Persisted rich data for URL: {url}")
        except sqlite3.OperationalError as e:
            if "no such table" in str(e):
                logger.warning("Cache table missing during rich SET. Re-initializing...")
                self._init_db()
                self.set_rich(url, data)  # Retry once
            else:
                logger.error(f"Rich cache SET error: {e}")
    
    def clear(self) -> None:
        """Clear all cached data (TRUNCATE)."""
        with self._get_conn() as conn:
            conn.execute("DELETE FROM product_cache")
            conn.commit()
        logger.info("Persistent Cache cleared")
    
    def get_stats(self) -> dict:
        """Get cache statistics."""
        with self._get_conn() as conn:
            count = conn.execute("SELECT COUNT(*) FROM product_cache").fetchone()[0]
            
        return {
            "size": count,
            "type": "sqlite",
            "path": self.db_path,
            "ttl": settings.cache_ttl
        }

# Global persistent cache instance
cache_manager = SQLiteCacheManager()

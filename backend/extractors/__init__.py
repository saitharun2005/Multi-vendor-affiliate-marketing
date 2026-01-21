"""Extractor implementations for different platforms."""
from .base import BaseExtractor
from .amazon import AmazonExtractor
from .flipkart import FlipkartExtractor

__all__ = ['BaseExtractor', 'AmazonExtractor', 'FlipkartExtractor']

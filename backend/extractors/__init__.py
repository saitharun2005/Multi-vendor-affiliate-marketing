"""Extractor implementations for different platforms."""
from models import Platform
from .base import BaseExtractor
from .amazon import AmazonExtractor
from .flipkart import FlipkartExtractor
from .myntra import MyntraExtractor
from .ajio import AjioExtractor
from .meesho import MeeshoExtractor
from .jiomart import JioMartExtractor
from .croma import CromaExtractor
from .reliancedigital import RelianceDigitalExtractor
from .tatacliq import TataCliqExtractor
from .nykaa import NykaaExtractor


_EXTRACTOR_CLASS_MAP = {
    Platform.AMAZON.value: AmazonExtractor,
    Platform.FLIPKART.value: FlipkartExtractor,
    Platform.MYNTRA.value: MyntraExtractor,
    Platform.AJIO.value: AjioExtractor,
    Platform.MEESHO.value: MeeshoExtractor,
    Platform.JIOMART.value: JioMartExtractor,
    Platform.CROMA.value: CromaExtractor,
    Platform.RELIANCE_DIGITAL.value: RelianceDigitalExtractor,
    Platform.TATA_CLIQ.value: TataCliqExtractor,
    Platform.NYKAA.value: NykaaExtractor,
}


def get_extractor(platform: str):
    """Return an extractor instance for a platform value."""
    key = platform.value if isinstance(platform, Platform) else str(platform)
    cls = _EXTRACTOR_CLASS_MAP.get(key)
    if not cls:
        raise ValueError(f"Unsupported platform: {platform}")
    return cls()

__all__ = [
    'BaseExtractor',
    'AmazonExtractor',
    'FlipkartExtractor',
    'MyntraExtractor',
    'AjioExtractor',
    'MeeshoExtractor',
    'JioMartExtractor',
    'CromaExtractor',
    'RelianceDigitalExtractor',
    'TataCliqExtractor',
    'NykaaExtractor',
    'get_extractor',
]

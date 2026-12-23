"""The generated-content cache: one JSON file per item, atomic writes, one generation per key at a time.

Public interface: `ContentCache` (the store) and `content_key` (the file name of an item).
"""

from api.infra.cache.keys import content_key
from api.infra.cache.store import ContentCache

__all__ = ["ContentCache", "content_key"]

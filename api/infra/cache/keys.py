"""The key of a generated item: `<feature>/<sha1>` of its parts (the last one is the prompt version)."""

import hashlib


def content_key(feature: str, *parts: str) -> str:
    """Changing any part, the prompt version included, gives another key: old answers are simply not found."""
    digest = hashlib.sha1("|".join(parts).encode("utf-8"), usedforsecurity=False).hexdigest()
    return f"{feature}/{digest}"

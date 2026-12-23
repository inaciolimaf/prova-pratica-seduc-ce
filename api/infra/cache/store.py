"""The file store. Writes go to a temporary file renamed into place: a reader never sees half an item."""

import asyncio
import os
import tempfile
from collections.abc import Awaitable, Callable
from pathlib import Path


class ContentCache:
    """`get_or_create` runs `create` once per key: a second request for the same key waits for the first."""

    def __init__(self, root: Path) -> None:
        self._root = root
        self._locks: dict[str, asyncio.Lock] = {}

    def read(self, key: str) -> str | None:
        path = self._root / f"{key}.json"
        if not path.is_file():
            return None
        return path.read_text(encoding="utf-8")

    def write(self, key: str, text: str) -> None:
        path = self._root / f"{key}.json"
        path.parent.mkdir(parents=True, exist_ok=True)
        descriptor, temporary = tempfile.mkstemp(dir=path.parent, prefix=".", suffix=".tmp")
        try:
            with os.fdopen(descriptor, "w", encoding="utf-8") as file:
                file.write(text)
            os.replace(temporary, path)
        except BaseException:
            Path(temporary).unlink(missing_ok=True)
            raise

    async def get_or_create(self, key: str, create: Callable[[], Awaitable[str]]) -> str:
        async with self._locks.setdefault(key, asyncio.Lock()):
            cached = self.read(key)
            if cached is not None:
                return cached
            text = await create()
            self.write(key, text)
            return text

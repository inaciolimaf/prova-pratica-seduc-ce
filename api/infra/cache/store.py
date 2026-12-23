"""The file store. Writes go to a temporary file, flushed to disk, then renamed into place: a reader never
sees half an item, and a power cut after the rename does not leave an empty one. File I/O runs in a worker
thread so it never blocks the event loop."""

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
                file.flush()
                os.fsync(file.fileno())
            os.replace(temporary, path)
        except BaseException:
            Path(temporary).unlink(missing_ok=True)
            raise
        _sync_directory(path.parent)

    async def get_or_create(
        self,
        key: str,
        create: Callable[[], Awaitable[str]],
        accept: Callable[[str], bool] | None = None,
    ) -> str:
        """The stored item when it is there and `accept` takes it; otherwise `create`, stored in its place."""
        async with self._locks.setdefault(key, asyncio.Lock()):
            cached = await asyncio.to_thread(self.read, key)
            if cached is not None and (accept is None or accept(cached)):
                return cached
            text = await create()
            await asyncio.to_thread(self.write, key, text)
            return text


def _sync_directory(directory: Path) -> None:
    """Flushes the directory entry too, so the rename survives a crash (POSIX systems)."""
    descriptor = os.open(directory, os.O_RDONLY)
    try:
        os.fsync(descriptor)
    finally:
        os.close(descriptor)

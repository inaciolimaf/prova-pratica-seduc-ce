"""The contract every model client meets. Tests use `FakeLLM`; the suite never calls the network."""

from collections.abc import AsyncGenerator
from typing import Protocol


class LLMClient(Protocol):
    def stream(self, prompt: str) -> AsyncGenerator[str, None]:
        """The answer as text chunks, as the model writes them."""
        ...

    async def complete(self, prompt: str) -> str:
        """The whole answer."""
        ...

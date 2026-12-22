"""The language model: a protocol, the OpenRouter client, the fake for tests and the factory."""

from api.infra.llm.errors import LLMError, LLMRateLimitedError, LLMUnavailableError
from api.infra.llm.factory import build_llm
from api.infra.llm.protocol import LLMClient

__all__ = ["LLMClient", "LLMError", "LLMRateLimitedError", "LLMUnavailableError", "build_llm"]

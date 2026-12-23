"""The language model: a protocol, the OpenRouter client, the fake for tests, the factory, and the shared
way to ask for a JSON answer (`ask_json`, with each module's product text in `ProductErrors`)."""

from api.infra.llm.ask import ProductErrors, ask_json, complete_text
from api.infra.llm.errors import LLMError, LLMRateLimitedError, LLMUnavailableError
from api.infra.llm.factory import build_llm
from api.infra.llm.protocol import LLMClient

__all__ = [
    "LLMClient",
    "LLMError",
    "LLMRateLimitedError",
    "LLMUnavailableError",
    "ProductErrors",
    "ask_json",
    "build_llm",
    "complete_text",
]

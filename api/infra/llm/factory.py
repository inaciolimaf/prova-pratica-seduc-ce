"""Builds the client the process uses. No key means no model: the panel then answers 503."""

from api.core.config import Settings
from api.infra.llm.openrouter import OpenRouterClient
from api.infra.llm.protocol import LLMClient


def build_llm(cfg: Settings) -> LLMClient | None:
    key = cfg.openrouter_api_key
    if key is None or not key.get_secret_value():
        return None
    return OpenRouterClient(
        api_key=key.get_secret_value(), model=cfg.llm_model, provider=cfg.llm_provider or None
    )

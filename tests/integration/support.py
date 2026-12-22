"""The in-process client: the real application, no server, no network."""

import httpx

from api.core.main import create_app
from api.infra.llm import LLMClient


def client_for(llm: LLMClient | None) -> httpx.AsyncClient:
    app = create_app(llm)
    return httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test")

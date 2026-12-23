"""Shared fixtures for every test.

- **Isolation.** The autouse `isolated_environment` removes every variable `Settings` reads, so no test reads
  the machine's `.env` or its environment, and it runs in an empty temporary directory.
- **No network.** The autouse `no_network` fixture makes every real `httpx` transport raise. Tests that need
  the OpenRouter client replace the transport with `httpx.MockTransport`; the suite never calls a model.
"""

from collections.abc import Iterator

import httpx
import pytest

from api.core.config import settings

#: Every variable `Settings` reads. No test reads the machine's `.env` nor its environment.
SETTINGS_VARIABLES = (
    "ENVIRONMENT",
    "OPENROUTER_API_KEY",
    "LLM_MODEL",
    "LLM_PROVIDER",
    "DATA_PATH",
    "REFERENCES_PATH",
    "CONTENT_CACHE_PATH",
)


@pytest.fixture(autouse=True)
def isolated_environment(
    monkeypatch: pytest.MonkeyPatch, tmp_path_factory: pytest.TempPathFactory
) -> Iterator[None]:
    for name in SETTINGS_VARIABLES:
        monkeypatch.delenv(name, raising=False)
    monkeypatch.chdir(tmp_path_factory.mktemp("cwd"))  # no `.env` in the working directory
    monkeypatch.setenv("ENVIRONMENT", "test")
    # The generated-content cache of every test lives in its own temporary directory, never in the repository.
    monkeypatch.setenv("CONTENT_CACHE_PATH", str(tmp_path_factory.mktemp("content-cache")))
    settings.cache_clear()
    yield
    settings.cache_clear()


@pytest.fixture(autouse=True)
def no_network(monkeypatch: pytest.MonkeyPatch) -> None:
    """Any real outbound HTTP fails the test."""

    async def refuse(self: httpx.AsyncHTTPTransport, request: httpx.Request) -> httpx.Response:
        raise RuntimeError(f"a test tried to reach the network: {request.method} {request.url}")

    monkeypatch.setattr(httpx.AsyncHTTPTransport, "handle_async_request", refuse)

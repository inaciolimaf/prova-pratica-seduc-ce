"""Shared fixtures for every test.

- **Isolation.** The autouse `isolated_environment` removes every variable `Settings` reads, so no test reads
  the machine's `.env` or its environment, and it runs in an empty temporary directory.
- **No network.** The autouse `no_network` fixture makes every real `httpx` transport raise. Tests that need
  the OpenRouter client replace the transport with `httpx.MockTransport`; the suite never calls a model.
- **Cheap hashing.** The autouse fixture swaps argon2's hasher for the cheapest valid parameters (the
  `test-speed` skill). One unit test pins the production parameters.
- **Database.** `DATABASE_URL` points at `TEST_DATABASE_URL` (set by `make test-back`, see
  `tests/integration/conftest.py`), or at an unreachable port when it is not set: a test that needs the
  database then skips with a reason, and never reaches a developer's database.
"""

import os
from collections.abc import Iterator

import httpx
import pytest
from argon2 import PasswordHasher

from api.core.config import settings
from api.modules.auth import credentials

#: Every variable `Settings` reads. No test reads the machine's `.env` nor its environment.
SETTINGS_VARIABLES = (
    "ENVIRONMENT",
    "OPENROUTER_API_KEY",
    "LLM_MODEL",
    "LLM_PROVIDER",
    "DATA_PATH",
    "REFERENCES_PATH",
    "CONTENT_CACHE_PATH",
    "DATABASE_URL",
    "SESSION_COOKIE_SECURE",
)

#: Where a test without `TEST_DATABASE_URL` points: a port nothing listens on.
UNREACHABLE_DATABASE = "postgresql+asyncpg://ensaio:ensaio@127.0.0.1:1/ensaio_test"

#: The cheapest argon2id parameters that stay valid. Production keeps `credentials.PRODUCTION_PARAMETERS`.
TEST_HASHER = PasswordHasher(time_cost=1, memory_cost=8, parallelism=1)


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
    monkeypatch.setenv("DATABASE_URL", os.environ.get("TEST_DATABASE_URL") or UNREACHABLE_DATABASE)
    monkeypatch.setattr(credentials, "HASHER", TEST_HASHER)
    settings.cache_clear()
    yield
    settings.cache_clear()


@pytest.fixture(autouse=True)
def no_network(monkeypatch: pytest.MonkeyPatch) -> None:
    """Any real outbound HTTP fails the test."""

    async def refuse(self: httpx.AsyncHTTPTransport, request: httpx.Request) -> httpx.Response:
        raise RuntimeError(f"a test tried to reach the network: {request.method} {request.url}")

    monkeypatch.setattr(httpx.AsyncHTTPTransport, "handle_async_request", refuse)

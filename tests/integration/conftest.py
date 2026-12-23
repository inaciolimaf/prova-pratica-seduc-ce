"""Database and HTTP fixtures of the integration tests: the real application on the real Postgres.

- **Database.** `TEST_DATABASE_URL` (set by `make test-back`, or by CI). Without it, or when the database does
  not answer, every test that uses the database **skips with a reason**; the suite never reaches another
  database. `migrated_schema` runs `alembic upgrade head` once, and `downgrade base` at the end: the
  migrations are exercised in both directions on each run.
- **One transaction per test.** `db_connection` opens a transaction that is rolled back at the end of the test.
  The application's own commits become savepoints of it (`join_transaction_mode="create_savepoint"`), so the
  code commits freely and the test leaves nothing behind.
- **The client.** `make_client` builds the app with the test transaction behind its session factory and, by
  default, signs in the test administrator (`support.ADMIN_EMAIL`). `make_client(signed_in=False)` is the
  anonymous client.
"""

from __future__ import annotations

import asyncio
import os
from collections.abc import AsyncIterator, Iterator
from contextlib import asynccontextmanager

import httpx
import pytest
from alembic import command
from alembic.config import Config
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncConnection, AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.pool import NullPool

from api.core.config import REPO_ROOT
from api.core.db import CONNECTION_LIMITS, factory, transaction
from api.core.main import create_app
from api.infra.llm import LLMClient
from api.modules import auth
from api.modules.auth import Role, accounts
from tests.integration.support import ADMIN_EMAIL, ADMIN_PASSWORD, CSRF_HEADERS, MakeClient, sign_in

# Drives the application in-process through its routes: left out of `make test-unit`.
pytestmark = pytest.mark.integration


async def _answers(url: str) -> bool:
    engine = create_async_engine(url, poolclass=NullPool)
    try:
        async with engine.connect() as connection:
            await connection.execute(text("select 1"))
    except Exception:
        return False
    finally:
        await engine.dispose()
    return True


@pytest.fixture(scope="session")
def database_url() -> str:
    url = os.environ.get("TEST_DATABASE_URL")
    if not url:
        pytest.skip("TEST_DATABASE_URL is not set: run `make db-test` and `make test-back`")
    if not asyncio.run(_answers(url)):
        pytest.skip("the test database does not answer: start it with `make db`")
    return url


def _alembic_config(url: str) -> Config:
    config = Config(str(REPO_ROOT / "alembic.ini"))
    config.set_main_option("script_location", str(REPO_ROOT / "migrations"))
    config.set_main_option("sqlalchemy.url", url)
    return config


@pytest.fixture(scope="session")
def migrated_schema(database_url: str) -> Iterator[None]:
    config = _alembic_config(database_url)
    command.downgrade(config, "base")
    command.upgrade(config, "head")
    yield
    command.downgrade(config, "base")


@pytest.fixture
async def db_connection(migrated_schema: None, database_url: str) -> AsyncIterator[AsyncConnection]:
    engine = create_async_engine(
        database_url, poolclass=NullPool, connect_args={"server_settings": CONNECTION_LIMITS}
    )
    async with engine.connect() as connection:
        outer = await connection.begin()
        try:
            yield connection
        finally:
            await outer.rollback()
    await engine.dispose()


@pytest.fixture
def test_factory(db_connection: AsyncConnection) -> async_sessionmaker[AsyncSession]:
    """The application's session factory, bound to this test's transaction."""
    return async_sessionmaker(
        bind=db_connection, join_transaction_mode="create_savepoint", expire_on_commit=False
    )


@pytest.fixture
async def admin_account(test_factory: async_sessionmaker[AsyncSession]) -> None:
    """The test administrator, created in this test's transaction (rolled back with it)."""
    async with transaction(test_factory) as session:
        await accounts.create_user(
            session,
            email=ADMIN_EMAIL,
            name="Administradora de teste",
            password=ADMIN_PASSWORD,
            role=Role.ADMIN,
            must_change_password=False,
        )


@pytest.fixture
def make_client(test_factory: async_sessionmaker[AsyncSession], admin_account: None) -> MakeClient:
    @asynccontextmanager
    async def build(
        llm: LLMClient | None = None, *, signed_in: bool = True, overlapping: bool = False
    ) -> AsyncIterator[httpx.AsyncClient]:
        """`overlapping=True`: the test sends requests at the same time. One test connection cannot serve two
        requests at once, so the protection is replaced by a no-op and nobody signs in. Only the concurrency
        tests use it; every other test goes through the real protection."""
        app = create_app(llm)
        app.dependency_overrides[factory] = lambda: test_factory
        if overlapping:
            app.dependency_overrides[auth.require_session] = lambda: None
        transport = httpx.ASGITransport(app=app)
        headers = CSRF_HEADERS
        async with httpx.AsyncClient(transport=transport, base_url="http://test", headers=headers) as client:
            if signed_in and not overlapping:
                await sign_in(client)
            yield client

    return build


@pytest.fixture
async def db_session(test_factory: async_sessionmaker[AsyncSession]) -> AsyncIterator[AsyncSession]:
    """A session on the test transaction, for tests that check the rows directly."""
    async with test_factory() as session:
        yield session

"""Engine, session and the unit of work (PostgreSQL through SQLAlchemy async and asyncpg).

The transaction has a single owner: the unit of work. In a request it is the `DbSession` dependency: it
commits when the route ends without error and rolls back when it raises. Outside a request (the CLI), open the
same transaction with `transaction(session_factory())`. Routes and services do not call `commit()`; they
`flush()` when they need a generated id. A write that must survive the request's own error returns the error
response instead of raising (see `api.core.errors.error_response`).

Every connection carries `CONNECTION_LIMITS`: without them a stuck request holds a connection forever
(Postgres waits for a client that never answers). Migrations (`migrations/env.py`) open their own connections.

`DbSession` uses `Depends(session, scope="function")`: with the default scope FastAPI runs the code after the
dependency's `yield` after the response is sent, so a commit that fails there would reach the client as 200.
"""

from __future__ import annotations

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from functools import lru_cache
from typing import Annotated

from fastapi import Depends
from sqlalchemy.ext.asyncio import AsyncEngine, AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import DeclarativeBase

from api.core.config import settings

#: Postgres' default for each is 0 (no limit). Every connection of the application gets these.
CONNECTION_LIMITS = {
    "lock_timeout": "10s",
    "statement_timeout": "30s",
    "idle_in_transaction_session_timeout": "60s",
}


class Base(DeclarativeBase):
    """The base of every table. Models are imported by their module, and by `migrations/env.py`."""


@lru_cache(maxsize=1)
def engine() -> AsyncEngine:
    return create_async_engine(
        settings().database_url,
        pool_pre_ping=True,
        echo=False,
        connect_args={"server_settings": CONNECTION_LIMITS},
    )


@lru_cache(maxsize=1)
def session_factory() -> async_sessionmaker[AsyncSession]:
    return async_sessionmaker(engine(), expire_on_commit=False)


def factory() -> async_sessionmaker[AsyncSession]:
    """A dependency apart from the session, so a test swaps only the factory (bound to its own
    transaction).
    """
    return session_factory()


@asynccontextmanager
async def transaction(open_session: async_sessionmaker[AsyncSession]) -> AsyncIterator[AsyncSession]:
    """One session, one transaction: committed when the block ends, rolled back when it raises."""
    async with open_session() as db_session:
        try:
            yield db_session
        except BaseException:
            await db_session.rollback()
            raise
        await db_session.commit()


async def session(
    open_session: Annotated[async_sessionmaker[AsyncSession], Depends(factory)],
) -> AsyncIterator[AsyncSession]:
    async with transaction(open_session) as db_session:
        yield db_session


DbSession = Annotated[AsyncSession, Depends(session, scope="function")]


async def close() -> None:
    """Closes the pool and forgets the singletons (end of the CLI, shutdown)."""
    if engine.cache_info().currsize:
        await engine().dispose()
        engine.cache_clear()
        session_factory.cache_clear()

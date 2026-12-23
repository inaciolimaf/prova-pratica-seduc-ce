"""Helpers of the integration tests: the test account, its sign-in and the client's default headers."""

from __future__ import annotations

from collections.abc import Callable
from contextlib import AbstractAsyncContextManager

import httpx
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from api.core.db import transaction
from api.modules.auth import Role, accounts

AsyncSessionmaker = async_sessionmaker[AsyncSession]

#: Test-only account, created in each test's transaction. Its password is a fixture, not a secret.
ADMIN_EMAIL = "admin@ensaio.test"
ADMIN_PASSWORD = "senha-de-teste"
#: The header every browser request carries (`rules.CSRF_HEADER`). Every test client sends it by default.
CSRF_HEADERS = {"X-Requested-With": "ensaio"}

#: `make_client(llm=None, signed_in=True)`: an async context manager yielding the in-process client.
MakeClient = Callable[..., AbstractAsyncContextManager[httpx.AsyncClient]]


async def sign_in(
    client: httpx.AsyncClient, email: str = ADMIN_EMAIL, password: str = ADMIN_PASSWORD
) -> None:
    response = await client.post("/api/auth/login", json={"email": email, "password": password})
    assert response.status_code == 200, response.text


async def add_user(
    open_session: AsyncSessionmaker,
    *,
    email: str,
    password: str,
    role: Role = Role.USER,
    must_change: bool = False,
    active: bool = True,
) -> int:
    """A user in the test transaction, for the tests that need one besides the administrator."""
    async with transaction(open_session) as session:
        user = await accounts.create_user(
            session,
            email=email,
            name=email.split("@")[0].title(),
            password=password,
            role=role,
            must_change_password=must_change,
        )
        user.active = active
        await session.flush()
        return user.id

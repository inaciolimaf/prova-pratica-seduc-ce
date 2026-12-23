"""Server-side sessions.

The cookie carries a random token; the `sessions` table decides whether it still works.

The expiry slides: each use (at most every `SESSION_REFRESH_AFTER`) moves it `SESSION_TTL` ahead, and the
cookie is sent again with the same lifetime. Logout deletes the device's row; a password change, a reset or a
deactivation deletes the other rows of the account (`revoke_all`, with the device that keeps its session).
"""

from __future__ import annotations

from fastapi import Response
from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from api.core import clock
from api.core.config import settings
from api.modules.auth import rules
from api.modules.auth.credentials import new_token, token_hash
from api.modules.auth.models import User, UserSession

COOKIE_NAME = "ensaio_session"


async def open_session(session: AsyncSession, user: User) -> str:
    """Creates the device's session and returns the cookie token (the only time it exists in clear)."""
    now = clock.now()
    # Rows already past their expiry protect nothing: they go on each new sign-in.
    await session.execute(delete(UserSession).where(UserSession.expires_at <= now))
    token = new_token()
    session.add(
        UserSession(
            id_hash=token_hash(token),
            user_id=user.id,
            created_at=now,
            last_seen_at=now,
            expires_at=rules.session_expiry(now),
        )
    )
    await session.flush()
    return token


async def user_of(session: AsyncSession, token: str) -> User | None:
    """The active user of a live session, its expiry slid when due; None when there is no live session."""
    now = clock.now()
    row = (
        await session.execute(
            select(UserSession, User)
            .join(User, User.id == UserSession.user_id)
            .where(UserSession.id_hash == token_hash(token), User.active.is_(True))
        )
    ).first()
    if row is None or not rules.is_live(row[0].expires_at, now):
        return None
    user_session, user = row
    if rules.refresh_due(user_session.last_seen_at, now):
        user_session.last_seen_at = now
        user_session.expires_at = rules.session_expiry(now)
        await session.flush()
    return user


async def revoke(session: AsyncSession, token: str) -> None:
    await session.execute(delete(UserSession).where(UserSession.id_hash == token_hash(token)))


async def revoke_all(session: AsyncSession, user_id: int, keep_token: str | None = None) -> None:
    """Ends every session of the account, except the one holding `keep_token` (the device that made the
    change).
    """
    statement = delete(UserSession).where(UserSession.user_id == user_id)
    if keep_token is not None:
        statement = statement.where(UserSession.id_hash != token_hash(keep_token))
    await session.execute(statement)


def set_cookie(response: Response, token: str) -> None:
    response.set_cookie(
        key=COOKIE_NAME,
        value=token,
        max_age=int(rules.SESSION_TTL.total_seconds()),
        httponly=True,
        samesite="lax",
        secure=settings().secure_cookies,
        path="/",
    )


def clear_cookie(response: Response) -> None:
    response.delete_cookie(COOKIE_NAME, path="/", httponly=True, samesite="lax")

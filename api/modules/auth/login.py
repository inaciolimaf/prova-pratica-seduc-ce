"""Signing in: the one place where an email and a password become a user."""

from __future__ import annotations

import secrets

from sqlalchemy.ext.asyncio import AsyncSession

from api.core import clock
from api.core.errors import AppError
from api.modules.auth import accounts, attempts, rules
from api.modules.auth.credentials import check_password, hash_password
from api.modules.auth.models import User

#: A hash that no one knows the password of. It is checked when the email is unknown, so an unknown
#: email takes as long as a wrong password: the time of the answer does not reveal who has an account.
_decoy: str | None = None


async def _password_is_right(user: User | None, password: str) -> bool:
    global _decoy  # one hash, made on the first unknown email
    if user is not None:
        return await check_password(password, user.password_hash)
    if _decoy is None:
        _decoy = await hash_password(secrets.token_urlsafe(16))
    await check_password(password, _decoy)
    return False


def _invalid_credentials() -> AppError:
    # Unknown, inactive and wrong password get the same answer: sign-in does not reveal who has an account.
    return AppError(
        status_code=401,
        title="Não foi possível entrar",
        detail="E-mail ou senha incorretos.",
        kind="auth/login",
    )


async def sign_in(session: AsyncSession, email: str, password: str, ip: str) -> User:
    """The active user who got the password right. A failure is recorded before the error leaves."""
    normalized = rules.normalize_email(email)
    await attempts.one_at_a_time(session, ip)
    await attempts.check(session, normalized, ip)
    user = await accounts.by_email(session, normalized)
    right = await _password_is_right(user, password)
    if user is None or not user.active or not right:
        await attempts.record_failure(session, normalized, ip)
        raise _invalid_credentials()
    await attempts.reset(session, normalized, ip)
    user.last_login_at = clock.now()
    await session.flush()
    return user

"""Failed sign-ins, counted in the database (`rules.MAX_FAILURES` in `rules.ATTEMPT_WINDOW`, per email and
address).

Only a failure counts: a blocked attempt does not, so whoever keeps trying cannot extend the block forever,
and a correct password clears the pair's failures. The advisory lock keeps two sign-ins from one address from
both passing the check before either failure is recorded.
"""

from __future__ import annotations

import math

from sqlalchemy import delete, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from api.core import clock
from api.core.errors import AppError
from api.modules.auth import rules
from api.modules.auth.models import LoginAttempt

#: First key of the advisory lock: no other use of a lock can collide with a sign-in.
_LOCK_SPACE = 20_261_124


class TooManyAttemptsError(AppError):
    def __init__(self, seconds: int) -> None:
        super().__init__(
            status_code=429,
            title="Muitas tentativas",
            detail=f"Muitas tentativas de entrar. Tente de novo em {_in_words(seconds)}.",
            kind="auth/too-many-attempts",
            headers={"Retry-After": str(seconds)},
        )
        self.seconds = seconds


def _in_words(seconds: int) -> str:
    if seconds < 60:
        return f"{seconds} segundo{'s' if seconds > 1 else ''}"
    minutes = math.ceil(seconds / 60)
    return f"{minutes} minuto{'s' if minutes > 1 else ''}"


async def one_at_a_time(session: AsyncSession, ip: str) -> None:
    """Holds the other sign-ins from this address until this transaction ends."""
    await session.execute(select(func.pg_advisory_xact_lock(_LOCK_SPACE, func.hashtext(ip))))


async def check(session: AsyncSession, email: str, ip: str) -> None:
    """Raises `TooManyAttemptsError` (429, `Retry-After`) when this email from this address is blocked."""
    moment = clock.now()
    failures = (
        await session.scalars(
            select(LoginAttempt.occurred_at).where(
                LoginAttempt.email == email,
                LoginAttempt.ip == ip,
                LoginAttempt.occurred_at > moment - rules.ATTEMPT_WINDOW,
            )
        )
    ).all()
    wait = rules.attempt_wait_seconds(list(failures), moment)
    if wait:
        raise TooManyAttemptsError(wait)


async def record_failure(session: AsyncSession, email: str, ip: str) -> None:
    """Records the failure and deletes the ones already out of the window."""
    moment = clock.now()
    await session.execute(
        delete(LoginAttempt).where(LoginAttempt.occurred_at <= moment - rules.ATTEMPT_WINDOW)
    )
    session.add(LoginAttempt(email=email, ip=ip, occurred_at=moment))
    await session.flush()


async def reset(session: AsyncSession, email: str, ip: str) -> None:
    await session.execute(delete(LoginAttempt).where(LoginAttempt.email == email, LoginAttempt.ip == ip))

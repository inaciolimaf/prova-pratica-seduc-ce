"""Who is calling: the session cookie, the CSRF header and the role. Every protected route goes through here.

- `signed_in_user`: a live session (401) and the CSRF header on state-changing requests (403). Used by the
  account
  routes, which work even when the password must be changed.
- `require_session`: `signed_in_user` plus the forced password change (403 until the user changes it).
  Applied to
  every route of the API by `api/core/main.py`, except the public ones.
- `require_admin`: `require_session` plus the role (403 for a user).
- `csrf_guard`: only the header, for the public sign-in.
"""

from __future__ import annotations

from typing import Annotated

from fastapi import Cookie, Depends, Request, Response

from api.core.db import DbSession
from api.core.errors import AppError
from api.modules.auth import rules
from api.modules.auth.models import Role, User
from api.modules.auth.sessions import COOKIE_NAME, set_cookie, user_of


def _error(status: int, title: str, detail: str, kind: str) -> AppError:
    return AppError(status_code=status, title=title, detail=detail, kind=kind)


def csrf_guard(request: Request) -> None:
    if not rules.csrf_ok(request.method, request.headers.get(rules.CSRF_HEADER)):
        raise _error(
            403, "Requisição recusada", "Requisição recusada: cabeçalho de segurança ausente.", "auth/csrf"
        )


async def signed_in_user(
    request: Request,
    response: Response,
    session: DbSession,
    session_cookie: Annotated[str | None, Cookie(alias=COOKIE_NAME)] = None,
) -> User:
    if not session_cookie:
        raise _error(401, "Não autenticado", "Entre para continuar.", "auth/session")
    user = await user_of(session, session_cookie)
    if user is None:
        raise _error(401, "Não autenticado", "A sessão terminou. Entre de novo.", "auth/session")
    csrf_guard(request)
    set_cookie(response, session_cookie)
    return user


SignedIn = Annotated[User, Depends(signed_in_user)]


async def require_session(user: SignedIn) -> User:
    if user.must_change_password:
        raise _error(403, "Troque a senha", "Troque a senha antes de continuar.", "auth/must-change-password")
    return user


async def require_admin(user: Annotated[User, Depends(require_session)]) -> User:
    if user.role != Role.ADMIN:
        raise _error(403, "Acesso restrito", "Só o administrador pode fazer isso.", "auth/admin-only")
    return user


Admin = Annotated[User, Depends(require_admin)]

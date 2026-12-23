"""The account routes: sign in (public), sign out, who am I, change the password.

Mounted by `api/core/main.py`.
"""

from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Cookie, Depends, Request, Response
from fastapi.responses import JSONResponse

from api.core.db import DbSession
from api.core.errors import AppError, error_response
from api.modules.auth import accounts
from api.modules.auth.deps import SignedIn, csrf_guard, signed_in_user
from api.modules.auth.login import sign_in
from api.modules.auth.models import User
from api.modules.auth.schemas import LoginBody, PasswordChangeBody, UserDto
from api.modules.auth.sessions import COOKIE_NAME, clear_cookie, open_session, revoke, revoke_all, set_cookie

#: Public: the sign-in. It still needs the CSRF header, so a cross-site page cannot make a login.
public_router = APIRouter(prefix="/api/auth", tags=["auth"], dependencies=[Depends(csrf_guard)])
#: Signed in, but the password may still have to change: these routes are how that happens.
account_router = APIRouter(prefix="/api/auth", tags=["auth"], dependencies=[Depends(signed_in_user)])


def user_dto(user: User) -> UserDto:
    return UserDto(
        id=user.id,
        name=user.name,
        email=user.email,
        role=user.role,
        must_change_password=user.must_change_password,
    )


@public_router.post("/login", response_model=UserDto, summary="Sign in with email and password")
async def login(
    body: LoginBody, request: Request, response: Response, session: DbSession
) -> UserDto | JSONResponse:
    ip = request.client.host if request.client else "unknown"
    try:
        user = await sign_in(session, body.email, body.password, ip)
    except AppError as error:
        # Returned, not raised: the failed attempt recorded by `sign_in` must survive the request.
        return error_response(request, error)
    set_cookie(response, await open_session(session, user))
    return user_dto(user)


@account_router.post("/logout", status_code=204, summary="Sign out: ends this device's session")
async def logout(
    response: Response,
    session: DbSession,
    session_cookie: Annotated[str | None, Cookie(alias=COOKIE_NAME)] = None,
) -> None:
    if session_cookie:
        await revoke(session, session_cookie)
    clear_cookie(response)


@account_router.get("/me", response_model=UserDto, summary="The signed-in user")
async def me(user: SignedIn) -> UserDto:
    return user_dto(user)


@account_router.post("/password", status_code=204, summary="Change my password")
async def change_password(
    body: PasswordChangeBody,
    user: SignedIn,
    session: DbSession,
    session_cookie: Annotated[str | None, Cookie(alias=COOKIE_NAME)] = None,
) -> None:
    await accounts.change_password(session, user, body.current_password, body.new_password)
    await revoke_all(session, user.id, keep_token=session_cookie)

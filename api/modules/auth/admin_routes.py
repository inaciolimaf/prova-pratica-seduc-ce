"""The admin's routes: list, create, change and reset the users. Admin only (403 for a user, 401 without a
session).
"""

from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Cookie, Depends

from api.core.db import DbSession
from api.modules.auth import accounts
from api.modules.auth.deps import Admin, require_admin
from api.modules.auth.models import User
from api.modules.auth.routes import user_dto
from api.modules.auth.schemas import AdminUserDto, NewUserBody, PasswordResetBody, UserPatchBody
from api.modules.auth.sessions import COOKIE_NAME, revoke_all

router = APIRouter(prefix="/api/admin/users", tags=["admin"], dependencies=[Depends(require_admin)])


def admin_user_dto(user: User) -> AdminUserDto:
    base = user_dto(user)
    return AdminUserDto(
        **base.model_dump(),
        active=user.active,
        last_login_at=user.last_login_at,
    )


@router.get("", response_model=list[AdminUserDto], summary="Every user, active or not")
async def list_users(session: DbSession) -> list[AdminUserDto]:
    return [admin_user_dto(user) for user in await accounts.list_users(session)]


@router.post(
    "",
    response_model=AdminUserDto,
    status_code=201,
    summary="Create a user with an initial password (the user changes it at first sign-in)",
)
async def create_user(body: NewUserBody, session: DbSession) -> AdminUserDto:
    user = await accounts.create_user(
        session,
        email=body.email,
        name=body.name,
        password=body.password,
        role=body.role,
        must_change_password=True,
    )
    return admin_user_dto(user)


@router.patch("/{user_id}", response_model=AdminUserDto, summary="Change name, role or activation")
async def update_user(user_id: int, body: UserPatchBody, admin: Admin, session: DbSession) -> AdminUserDto:
    target = await accounts.by_id(session, user_id)
    await accounts.update_user(session, admin, target, name=body.name, role=body.role, active=body.active)
    if body.active is False:
        await revoke_all(session, target.id)
    return admin_user_dto(target)


@router.post("/{user_id}/password", status_code=204, summary="Reset a password (the user must change it)")
async def reset_password(
    user_id: int,
    body: PasswordResetBody,
    admin: Admin,
    session: DbSession,
    session_cookie: Annotated[str | None, Cookie(alias=COOKIE_NAME)] = None,
) -> None:
    target = await accounts.by_id(session, user_id)
    await accounts.set_password(session, target, body.password)
    # Every other session of that account ends; the admin keeps his own device only when he resets his own
    # password.
    keep = session_cookie if target.id == admin.id else None
    await revoke_all(session, target.id, keep_token=keep)

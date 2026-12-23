"""Accounts: create, list, change role or activation, reset and change the password.

Every write that ends sessions says so in its docstring. The rules are in `rules.py`; this module reads and
writes the `users` table and raises the product errors (pt-BR `detail`, stable `kind`).
"""

from __future__ import annotations

from collections.abc import Sequence

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from api.core.errors import AppError
from api.modules.auth import rules
from api.modules.auth.credentials import check_password, hash_password
from api.modules.auth.models import Role, User


def _invalid(detail: str, kind: str, status: int = 422) -> AppError:
    return AppError(status_code=status, title="Dados inválidos", detail=detail, kind=kind)


async def by_email(session: AsyncSession, email: str) -> User | None:
    return await session.scalar(select(User).where(User.email == rules.normalize_email(email)))


async def by_id(session: AsyncSession, user_id: int) -> User:
    user = await session.get(User, user_id)
    if user is None:
        raise AppError(
            status_code=404,
            title="Não encontrado",
            detail="Usuário não encontrado.",
            kind="accounts/not-found",
        )
    return user


async def list_users(session: AsyncSession) -> Sequence[User]:
    return (await session.scalars(select(User).order_by(User.name, User.id))).all()


def check_password_rule(password: str) -> None:
    if rules.password_too_short(password):
        raise _invalid(
            f"A senha precisa ter pelo menos {rules.MIN_PASSWORD_LENGTH} caracteres.",
            "accounts/short-password",
        )


def check_email_rule(email: str) -> str:
    normalized = rules.normalize_email(email)
    if not rules.is_email(normalized):
        raise _invalid("Informe um e-mail válido.", "accounts/invalid-email")
    return normalized


async def create_user(
    session: AsyncSession,
    *,
    email: str,
    name: str,
    password: str,
    role: Role,
    must_change_password: bool,
) -> User:
    """A new account. A user created by the admin gets `must_change_password`; the owner's CLI account does
    not.
    """
    normalized = check_email_rule(email)
    check_password_rule(password)
    if await by_email(session, normalized) is not None:
        raise AppError(
            status_code=409,
            title="Já cadastrado",
            detail="Já existe um usuário com este e-mail.",
            kind="accounts/email-taken",
        )
    user = User(
        email=normalized,
        name=name,
        password_hash=await hash_password(password),
        role=role,
        active=True,
        must_change_password=must_change_password,
    )
    session.add(user)
    await session.flush()
    return user


async def update_user(
    session: AsyncSession,
    acting: User,
    target: User,
    *,
    name: str | None,
    role: Role | None,
    active: bool | None,
) -> User:
    """Changes what was given. An admin cannot deactivate or demote himself (`rules.would_lock_out`)."""
    new_role = role if role is not None else target.role
    new_active = active if active is not None else target.active
    if rules.would_lock_out(acting.id, target.id, active=new_active, admin=new_role == Role.ADMIN):
        raise AppError(
            status_code=409,
            title="Ação bloqueada",
            detail="Você não pode desativar nem tirar o próprio acesso de administrador.",
            kind="accounts/self-lockout",
        )
    if name is not None:
        target.name = name
    target.role = new_role
    target.active = new_active
    await session.flush()
    return target


async def set_password(session: AsyncSession, user: User, password: str) -> None:
    """Replaces the password and asks for a new one at the next sign-in. Sessions are the caller's to end."""
    check_password_rule(password)
    user.password_hash = await hash_password(password)
    user.must_change_password = True
    await session.flush()


async def change_password(session: AsyncSession, user: User, current: str, new: str) -> None:
    """The user's own change: needs the current password; clears `must_change_password`."""
    if not await check_password(current, user.password_hash):
        raise _invalid("A senha atual está incorreta.", "accounts/wrong-password", status=400)
    check_password_rule(new)
    user.password_hash = await hash_password(new)
    user.must_change_password = False
    await session.flush()

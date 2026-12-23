"""The wire shapes of accounts (camelCase on the wire). Passwords are never returned."""

from __future__ import annotations

from datetime import datetime
from typing import Annotated

from pydantic import Field, StringConstraints

from api.core.schema import CamelModel, NonEmpty, Trimmed
from api.modules.auth import rules
from api.modules.auth.models import Role

PasswordText = Annotated[str, StringConstraints(min_length=1, max_length=rules.MAX_PASSWORD_LENGTH)]
PersonName = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)]


class LoginBody(CamelModel):
    email: Trimmed = Field(max_length=254)
    password: PasswordText


class UserDto(CamelModel):
    id: int
    name: str
    email: str
    role: Role
    must_change_password: bool


class AdminUserDto(UserDto):
    active: bool
    last_login_at: datetime | None


class PasswordChangeBody(CamelModel):
    current_password: PasswordText
    new_password: PasswordText


class NewUserBody(CamelModel):
    name: PersonName
    email: Trimmed = Field(max_length=254)
    role: Role
    password: PasswordText


class UserPatchBody(CamelModel):
    name: NonEmpty | None = Field(default=None, max_length=80)
    role: Role | None = None
    active: bool | None = None


class PasswordResetBody(CamelModel):
    password: PasswordText

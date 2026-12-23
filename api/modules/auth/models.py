"""Tables of the accounts: users, their sessions and the failed sign-ins. Migration `0001_accounts`."""

from __future__ import annotations

import enum
from datetime import datetime

from sqlalchemy import BigInteger, Boolean, DateTime, Enum, ForeignKey, Index, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column

from api.core.db import Base


class Role(enum.StrEnum):
    """`admin` registers users and sees the admin screens; `user` uses the app only."""

    ADMIN = "admin"
    USER = "user"


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    #: Lowercase, unique. What the person types to sign in.
    email: Mapped[str] = mapped_column(String(254), unique=True, nullable=False)
    name: Mapped[str] = mapped_column(String(80), nullable=False)
    #: argon2id (`credentials/passwords.py`). The cost parameters travel inside the hash.
    password_hash: Mapped[str] = mapped_column(Text, nullable=False)
    role: Mapped[Role] = mapped_column(
        Enum(
            Role,
            name="user_role",
            native_enum=False,
            create_constraint=True,
            length=10,
            values_callable=lambda roles: [role.value for role in roles],
        ),
        nullable=False,
    )
    #: Deactivated, never deleted. A deactivated user cannot sign in and loses every session.
    active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    #: Set for a new account and for a password reset by the admin: the next thing is a new password.
    must_change_password: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    last_login_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class UserSession(Base):
    """A signed-in device. The cookie holds a random token; the row holds only its SHA-256."""

    __tablename__ = "sessions"

    #: SHA-256 hex of the cookie token (`sessions.py`): a copy of the table cannot be replayed as a cookie.
    id_hash: Mapped[str] = mapped_column(String(64), primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    last_seen_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)

    __table_args__ = (
        Index("ix_sessions_user_id", "user_id"),
        Index("ix_sessions_expires_at", "expires_at"),
    )


class LoginAttempt(Base):
    """One failed sign-in, for one email from one address. In the database, so the limit holds for every
    worker.
    """

    __tablename__ = "login_attempts"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    #: Normalized (trimmed, lowercase). An unknown email counts the same as a wrong password.
    email: Mapped[str] = mapped_column(String(254), nullable=False)
    ip: Mapped[str] = mapped_column(String(64), nullable=False)
    occurred_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)

    __table_args__ = (
        Index("ix_login_attempts_email_ip", "email", "ip", "occurred_at"),
        Index("ix_login_attempts_occurred_at", "occurred_at"),
    )

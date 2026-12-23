"""Passwords (argon2id, off the event loop) and the random session tokens.

`HASHER` is the one object the code hashes and verifies with. Production uses the OWASP-style parameters of
`PRODUCTION_PARAMETERS`; `tests/conftest.py` swaps `HASHER` for the cheapest valid ones (the `test-speed`
skill). A stored hash carries its own parameters, so a change of the setting still verifies the old hashes.
"""

from __future__ import annotations

import asyncio
import hashlib
import secrets

from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError

TIME_COST = 3
MEMORY_COST = 65536
PARALLELISM = 4
PRODUCTION_PARAMETERS: dict[str, int] = {
    "time_cost": TIME_COST,
    "memory_cost": MEMORY_COST,
    "parallelism": PARALLELISM,
}

HASHER = PasswordHasher(time_cost=TIME_COST, memory_cost=MEMORY_COST, parallelism=PARALLELISM)
#: 32 random bytes: the cookie value. Its SHA-256 is the only thing the database keeps.
TOKEN_BYTES = 32


def password_hash_of(password: str) -> str:
    return HASHER.hash(password)


def password_matches(password: str, stored_hash: str) -> bool:
    try:
        return HASHER.verify(stored_hash, password)
    except (VerificationError, InvalidHashError):
        return False


async def hash_password(password: str) -> str:
    return await asyncio.to_thread(password_hash_of, password)


async def check_password(password: str, stored_hash: str) -> bool:
    return await asyncio.to_thread(password_matches, password, stored_hash)


def new_token() -> str:
    return secrets.token_urlsafe(TOKEN_BYTES)


def token_hash(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()

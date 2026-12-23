"""The pure rules of accounts and sessions: no database, no clock, no request. Unit-tested, mutation-tested.

The database code (`attempts.py`, `sessions.py`, `accounts.py`) asks these functions what to do and does it.
Each number here is a product rule: the attempt limit, the session length, the password minimum.
"""

from __future__ import annotations

import math
import re
from collections.abc import Sequence
from datetime import datetime, timedelta

#: A password shorter than this is refused when an account is created, reset or changed.
MIN_PASSWORD_LENGTH = 8
#: Longer input is refused before hashing: argon2 cost grows with the length (and it is a denial-of-service
#: lever).
MAX_PASSWORD_LENGTH = 256
#: Failed sign-ins for one email from one address that block the next one.
MAX_FAILURES = 5
#: The window those failures are counted in. Once the oldest counted failure leaves it, the block lifts.
ATTEMPT_WINDOW = timedelta(minutes=15)
#: How long a session lasts after its last use (it slides on each use).
SESSION_TTL = timedelta(days=30)
#: The expiry is written back at most this often, so a busy page does not write on every request.
SESSION_REFRESH_AFTER = timedelta(minutes=10)
#: The header every state-changing request must carry: a cross-site form cannot set it.
CSRF_HEADER = "X-Requested-With"
CSRF_VALUE = "ensaio"
SAFE_METHODS = frozenset({"GET", "HEAD", "OPTIONS"})
_EMAIL = re.compile(r"[^@\s]+@[^@\s]+\.[^@\s]+")


def normalize_email(value: str) -> str:
    return value.strip().lower()


def is_email(value: str) -> bool:
    return _EMAIL.fullmatch(value) is not None


def password_too_short(password: str) -> bool:
    return len(password) < MIN_PASSWORD_LENGTH


def attempt_wait_seconds(failures: Sequence[datetime], now: datetime) -> int:
    """Seconds until a new sign-in is allowed; 0 when fewer than `MAX_FAILURES` failures are in the window."""
    recent = sorted((moment for moment in failures if moment > now - ATTEMPT_WINDOW), reverse=True)
    if len(recent) < MAX_FAILURES:
        return 0
    oldest_counted = recent[MAX_FAILURES - 1]
    return max(1, math.ceil((oldest_counted + ATTEMPT_WINDOW - now).total_seconds()))


def session_expiry(now: datetime) -> datetime:
    return now + SESSION_TTL


def refresh_due(last_seen: datetime, now: datetime) -> bool:
    return now - last_seen >= SESSION_REFRESH_AFTER


def is_live(expires_at: datetime, now: datetime) -> bool:
    return expires_at > now


def csrf_ok(method: str, header_value: str | None) -> bool:
    return method.upper() in SAFE_METHODS or header_value == CSRF_VALUE


def would_lock_out(acting_id: int, target_id: int, *, active: bool, admin: bool) -> bool:
    """True when an admin's change would take his own access away: deactivating or demoting himself."""
    return acting_id == target_id and (not active or not admin)

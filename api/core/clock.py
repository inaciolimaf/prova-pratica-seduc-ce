"""The clock of the application: the one place that reads the time.

Tests move it (`monkeypatch.setattr(clock, "now", ...)`); nothing else reads `datetime.now`.
"""

from datetime import UTC, datetime


def now() -> datetime:
    return datetime.now(UTC)

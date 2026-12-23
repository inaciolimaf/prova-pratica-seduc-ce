"""The product rules of accounts and sessions, without the database: the numbers and the decisions.

Each test pins one rule; mutation testing (`make mutation`) checks that these tests fail when a rule changes.
"""

from datetime import timedelta

from api.core import clock
from api.modules.auth import rules

NOW = clock.now()
MINUTE = timedelta(minutes=1)


def test_the_product_numbers_are_pinned() -> None:
    assert rules.MIN_PASSWORD_LENGTH == 8
    assert rules.MAX_PASSWORD_LENGTH == 256
    assert rules.MAX_FAILURES == 5
    assert timedelta(minutes=15) == rules.ATTEMPT_WINDOW
    assert timedelta(days=30) == rules.SESSION_TTL
    assert timedelta(minutes=10) == rules.SESSION_REFRESH_AFTER
    assert rules.CSRF_HEADER == "X-Requested-With"
    assert rules.CSRF_VALUE == "ensaio"


def test_an_email_is_trimmed_and_lowercased() -> None:
    assert rules.normalize_email("  Dona@Ensaio.TEST ") == "dona@ensaio.test"


def test_an_email_needs_a_local_part_an_at_and_a_dotted_domain() -> None:
    assert rules.is_email("a@b.co")
    for value in ("ab.co", "a @b.co", "a@b", "@b.co", "a@b.co d", "a@@b.co"):
        assert not rules.is_email(value), value


def test_a_password_needs_eight_characters_and_no_more() -> None:
    assert rules.password_too_short("1234567")
    assert not rules.password_too_short("12345678")


def test_four_failures_do_not_block() -> None:
    failures = [NOW - MINUTE * k for k in range(1, 5)]
    assert rules.attempt_wait_seconds(failures, NOW) == 0


def test_five_failures_block_until_the_oldest_leaves_the_window() -> None:
    failures = [NOW - MINUTE * k for k in range(1, 6)]  # the oldest is 5 minutes old
    assert rules.attempt_wait_seconds(failures, NOW) == 10 * 60


def test_the_block_counts_the_fifth_most_recent_failure() -> None:
    failures = [NOW - MINUTE * k for k in range(1, 7)]  # six failures: the fifth most recent is 5 minutes old
    assert rules.attempt_wait_seconds(failures, NOW) == 10 * 60


def test_failures_outside_the_window_do_not_count() -> None:
    failures = [NOW - timedelta(minutes=20)] * 5
    assert rules.attempt_wait_seconds(failures, NOW) == 0


def test_a_failure_exactly_at_the_window_edge_does_not_count() -> None:
    failures = [NOW - rules.ATTEMPT_WINDOW] * 5
    assert rules.attempt_wait_seconds(failures, NOW) == 0


def test_a_block_is_at_least_one_second() -> None:
    almost_out = NOW - rules.ATTEMPT_WINDOW + timedelta(milliseconds=500)
    assert rules.attempt_wait_seconds([almost_out] * 5, NOW) == 1


def test_a_session_lasts_thirty_days_from_the_moment_it_is_used() -> None:
    assert rules.session_expiry(NOW) == NOW + timedelta(days=30)


def test_a_session_is_refreshed_once_ten_minutes_have_passed() -> None:
    assert rules.refresh_due(NOW - timedelta(minutes=10), NOW)
    assert not rules.refresh_due(NOW - timedelta(minutes=9, seconds=59), NOW)


def test_a_session_is_dead_at_its_expiry_instant() -> None:
    assert rules.is_live(NOW + MINUTE, NOW)
    assert not rules.is_live(NOW, NOW)
    assert not rules.is_live(NOW - MINUTE, NOW)


def test_safe_methods_need_no_header() -> None:
    for method in ("GET", "HEAD", "OPTIONS"):
        assert rules.csrf_ok(method, None), method


def test_state_changing_methods_need_the_header() -> None:
    for method in ("POST", "PATCH", "PUT", "DELETE"):
        assert not rules.csrf_ok(method, None), method
        assert not rules.csrf_ok(method, "outro"), method
        assert rules.csrf_ok(method, "ensaio"), method


def test_the_method_is_compared_in_any_case() -> None:
    assert not rules.csrf_ok("post", None)
    assert rules.csrf_ok("get", None)


def test_an_admin_cannot_deactivate_or_demote_himself() -> None:
    assert rules.would_lock_out(1, 1, active=False, admin=True)
    assert rules.would_lock_out(1, 1, active=True, admin=False)


def test_an_admin_can_change_himself_otherwise_and_others_freely() -> None:
    assert not rules.would_lock_out(1, 1, active=True, admin=True)
    assert not rules.would_lock_out(1, 2, active=False, admin=False)


def test_a_blocked_sign_in_says_how_long_in_words() -> None:
    from api.modules.auth.attempts import TooManyAttemptsError

    assert "em 30 segundos." in TooManyAttemptsError(30).detail
    assert "em 1 segundo." in TooManyAttemptsError(1).detail
    assert "em 2 minutos." in TooManyAttemptsError(90).detail
    assert "em 1 minuto." in TooManyAttemptsError(60).detail

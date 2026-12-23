"""Sign-in, sign-out, who am I, the password change, the session lifetime and the CSRF header (spec 03)."""

from datetime import timedelta

import pytest

from api.core import clock
from api.modules.auth import Role, rules
from tests.integration.support import ADMIN_EMAIL, ADMIN_PASSWORD, AsyncSessionmaker, MakeClient, add_user

pytestmark = pytest.mark.integration

LOGIN = "/api/auth/login"
WRONG = {"email": ADMIN_EMAIL, "password": "senha-errada"}
RIGHT = {"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}


async def test_sign_in_answers_the_user_and_sets_an_http_only_lax_cookie(make_client: MakeClient) -> None:
    async with make_client(signed_in=False) as client:
        response = await client.post(LOGIN, json=RIGHT)
    assert response.status_code == 200
    body = response.json()
    assert body["email"] == ADMIN_EMAIL
    assert body["role"] == "admin"
    assert body["mustChangePassword"] is False
    cookie = response.headers["set-cookie"]
    assert cookie.startswith("ensaio_session=")
    assert "HttpOnly" in cookie
    assert "samesite=lax" in cookie.lower()
    assert "Secure" not in cookie  # development: plain http on localhost


async def test_a_wrong_password_and_an_unknown_email_get_the_same_answer(make_client: MakeClient) -> None:
    async with make_client(signed_in=False) as client:
        wrong = await client.post(LOGIN, json=WRONG)
        unknown = await client.post(LOGIN, json={"email": "ninguem@ensaio.test", "password": "x" * 8})
    assert wrong.status_code == unknown.status_code == 401
    assert wrong.json()["detail"] == unknown.json()["detail"] == "E-mail ou senha incorretos."
    assert wrong.json()["type"] == "auth/login"


async def test_an_inactive_user_cannot_sign_in(
    make_client: MakeClient, test_factory: AsyncSessionmaker
) -> None:
    await add_user(test_factory, email="parada@ensaio.test", password="senha-boa-123", active=False)
    async with make_client(signed_in=False) as client:
        response = await client.post(LOGIN, json={"email": "parada@ensaio.test", "password": "senha-boa-123"})
    assert response.status_code == 401


async def test_the_email_is_case_insensitive_at_sign_in(make_client: MakeClient) -> None:
    async with make_client(signed_in=False) as client:
        response = await client.post(
            LOGIN, json={"email": "  ADMIN@ensaio.test ", "password": ADMIN_PASSWORD}
        )
    assert response.status_code == 200


async def test_five_failures_block_the_email_from_that_address_with_retry_after(
    make_client: MakeClient,
) -> None:
    async with make_client(signed_in=False) as client:
        for _ in range(rules.MAX_FAILURES):
            assert (await client.post(LOGIN, json=WRONG)).status_code == 401
        blocked = await client.post(LOGIN, json=RIGHT)
    assert blocked.status_code == 429
    assert blocked.headers["retry-after"].isdigit()
    assert int(blocked.headers["retry-after"]) > 0
    assert blocked.json()["type"] == "auth/too-many-attempts"
    assert blocked.json()["detail"].startswith("Muitas tentativas de entrar.")


async def test_a_blocked_attempt_does_not_extend_the_block(make_client: MakeClient) -> None:
    async with make_client(signed_in=False) as client:
        for _ in range(rules.MAX_FAILURES):
            await client.post(LOGIN, json=WRONG)
        first = await client.post(LOGIN, json=WRONG)
        second = await client.post(LOGIN, json=WRONG)
    assert first.status_code == second.status_code == 429
    assert int(first.headers["retry-after"]) >= int(second.headers["retry-after"])


async def test_a_correct_password_clears_the_failures(make_client: MakeClient) -> None:
    async with make_client(signed_in=False) as client:
        for _ in range(rules.MAX_FAILURES - 1):
            await client.post(LOGIN, json=WRONG)
        assert (await client.post(LOGIN, json=RIGHT)).status_code == 200
        for _ in range(rules.MAX_FAILURES - 1):
            assert (await client.post(LOGIN, json=WRONG)).status_code == 401


async def test_the_block_lifts_when_the_failures_leave_the_window(
    make_client: MakeClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    async with make_client(signed_in=False) as client:
        for _ in range(rules.MAX_FAILURES):
            await client.post(LOGIN, json=WRONG)
        later = clock.now() + rules.ATTEMPT_WINDOW + timedelta(seconds=1)
        monkeypatch.setattr(clock, "now", lambda: later)
        assert (await client.post(LOGIN, json=RIGHT)).status_code == 200


async def test_me_answers_the_signed_in_user_and_401_without_a_session(make_client: MakeClient) -> None:
    async with make_client(signed_in=False) as anonymous:
        missing = await anonymous.get("/api/auth/me")
    assert missing.status_code == 401
    assert missing.json()["detail"] == "Entre para continuar."
    async with make_client() as client:
        response = await client.get("/api/auth/me")
    assert response.status_code == 200
    assert response.json()["email"] == ADMIN_EMAIL


async def test_logout_ends_the_session_on_the_server(make_client: MakeClient) -> None:
    async with make_client() as client:
        token = client.cookies["ensaio_session"]
        assert (await client.post("/api/auth/logout")).status_code == 204
        client.cookies.set("ensaio_session", token)  # a copy of the cookie made before the logout
        after = await client.get("/api/auth/me")
    assert after.status_code == 401
    assert after.json()["detail"] == "A sessão terminou. Entre de novo."


async def test_a_session_expires_thirty_days_after_its_last_use(
    make_client: MakeClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    start = clock.now()
    async with make_client() as client:
        monkeypatch.setattr(clock, "now", lambda: start + timedelta(days=31))
        assert (await client.get("/api/auth/me")).status_code == 401


async def test_a_session_slides_on_use(make_client: MakeClient, monkeypatch: pytest.MonkeyPatch) -> None:
    start = clock.now()
    async with make_client() as client:
        monkeypatch.setattr(clock, "now", lambda: start + timedelta(days=29))
        assert (await client.get("/api/auth/me")).status_code == 200  # the expiry moves 30 days ahead
        monkeypatch.setattr(clock, "now", lambda: start + timedelta(days=58))
        assert (await client.get("/api/auth/me")).status_code == 200
        monkeypatch.setattr(clock, "now", lambda: start + timedelta(days=90))
        assert (await client.get("/api/auth/me")).status_code == 401


async def test_a_state_changing_request_needs_the_csrf_header(make_client: MakeClient) -> None:
    async with make_client() as client:
        refused = await client.post("/api/auth/logout", headers={"X-Requested-With": ""})
        allowed = await client.get("/api/auth/me", headers={"X-Requested-With": ""})
    assert refused.status_code == 403
    assert refused.json()["type"] == "auth/csrf"
    assert allowed.status_code == 200


async def test_the_sign_in_also_needs_the_csrf_header(make_client: MakeClient) -> None:
    async with make_client(signed_in=False) as client:
        response = await client.post(LOGIN, json=RIGHT, headers={"X-Requested-With": ""})
    assert response.status_code == 403


async def test_a_password_change_needs_the_current_password_and_a_long_enough_new_one(
    make_client: MakeClient,
) -> None:
    async with make_client() as client:
        wrong_current = await client.post(
            "/api/auth/password", json={"currentPassword": "errada-123", "newPassword": "nova-senha-123"}
        )
        too_short = await client.post(
            "/api/auth/password", json={"currentPassword": ADMIN_PASSWORD, "newPassword": "curta"}
        )
    assert wrong_current.status_code == 400
    assert wrong_current.json()["type"] == "accounts/wrong-password"
    assert too_short.status_code == 422
    assert too_short.json()["detail"] == "A senha precisa ter pelo menos 8 caracteres."


async def test_a_password_change_ends_the_other_sessions_and_keeps_this_one(make_client: MakeClient) -> None:
    async with make_client() as this_device, make_client() as other_device:
        changed = await this_device.post(
            "/api/auth/password",
            json={"currentPassword": ADMIN_PASSWORD, "newPassword": "nova-senha-123"},
        )
        assert changed.status_code == 204
        assert (await this_device.get("/api/auth/me")).status_code == 200
        assert (await other_device.get("/api/auth/me")).status_code == 401
    async with make_client(signed_in=False) as client:
        assert (await client.post(LOGIN, json=RIGHT)).status_code == 401
        new = await client.post(LOGIN, json={"email": ADMIN_EMAIL, "password": "nova-senha-123"})
    assert new.status_code == 200


async def test_a_user_who_must_change_the_password_reaches_only_me_and_the_change(
    make_client: MakeClient, test_factory: AsyncSessionmaker
) -> None:
    await add_user(test_factory, email="nova@ensaio.test", password="senha-inicial", must_change=True)
    async with make_client(signed_in=False) as client:
        login = await client.post(LOGIN, json={"email": "nova@ensaio.test", "password": "senha-inicial"})
        assert login.json()["mustChangePassword"] is True
        blocked = await client.get("/api/subjects")
        me = await client.get("/api/auth/me")
        changed = await client.post(
            "/api/auth/password", json={"currentPassword": "senha-inicial", "newPassword": "senha-nova-1"}
        )
        unlocked = await client.get("/api/subjects")
    assert blocked.status_code == 403
    assert blocked.json()["type"] == "auth/must-change-password"
    assert me.status_code == 200
    assert changed.status_code == 204
    assert unlocked.status_code == 200


async def test_the_role_of_a_plain_user_is_user(
    make_client: MakeClient, test_factory: AsyncSessionmaker
) -> None:
    await add_user(test_factory, email="usuaria@ensaio.test", password="senha-boa-123", role=Role.USER)
    async with make_client(signed_in=False) as client:
        response = await client.post(
            LOGIN, json={"email": "usuaria@ensaio.test", "password": "senha-boa-123"}
        )
    assert response.json()["role"] == "user"

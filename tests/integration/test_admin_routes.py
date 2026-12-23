"""The admin's user screen's API: list, create, change, reset. Admin only; the admin cannot lock himself out."""

import httpx
import pytest

from api.modules.auth import Role
from tests.integration.support import (
    ADMIN_EMAIL,
    AsyncSessionmaker,
    MakeClient,
    add_user,
    sign_in,
)

pytestmark = pytest.mark.integration

USERS = "/api/admin/users"
LOGIN = "/api/auth/login"


async def _create(client: httpx.AsyncClient, **fields: str) -> httpx.Response:
    body = {"name": "Irmã", "email": "irma@ensaio.test", "role": "user", "password": "senha-inicial"}
    body.update(fields)
    return await client.post(USERS, json=body)


async def test_only_an_admin_reaches_the_user_screen_api(
    make_client: MakeClient, test_factory: AsyncSessionmaker
) -> None:
    await add_user(test_factory, email="comum@ensaio.test", password="senha-boa-123")
    async with make_client(signed_in=False) as anonymous:
        assert (await anonymous.get(USERS)).status_code == 401
    async with make_client(signed_in=False) as user:
        await sign_in(user, "comum@ensaio.test", "senha-boa-123")
        forbidden = await user.get(USERS)
        assert forbidden.status_code == 403
        assert forbidden.json()["type"] == "auth/admin-only"
        assert (await user.post(USERS, json={})).status_code == 403


async def test_the_list_has_every_user_with_role_activity_and_last_login(make_client: MakeClient) -> None:
    async with make_client() as admin:
        response = await admin.get(USERS)
    assert response.status_code == 200
    (row,) = response.json()
    assert row["email"] == ADMIN_EMAIL
    assert row["role"] == "admin"
    assert row["active"] is True
    assert row["lastLoginAt"] is not None
    assert "passwordHash" not in row


async def test_the_admin_creates_a_user_who_must_change_the_initial_password(make_client: MakeClient) -> None:
    async with make_client() as admin:
        created = await _create(admin)
        assert created.status_code == 201
        body = created.json()
        assert body["role"] == "user"
        assert body["mustChangePassword"] is True
    async with make_client(signed_in=False) as irma:
        login = await irma.post(LOGIN, json={"email": "irma@ensaio.test", "password": "senha-inicial"})
    assert login.status_code == 200
    assert login.json()["mustChangePassword"] is True


async def test_an_email_already_registered_is_409(make_client: MakeClient) -> None:
    async with make_client() as admin:
        response = await _create(admin, email=ADMIN_EMAIL)
    assert response.status_code == 409
    assert response.json()["type"] == "accounts/email-taken"


async def test_an_invalid_email_and_a_short_initial_password_are_422(make_client: MakeClient) -> None:
    async with make_client() as admin:
        bad_email = await _create(admin, email="sem-arroba")
        short = await _create(admin, password="curta")
    assert bad_email.status_code == 422
    assert bad_email.json()["type"] == "accounts/invalid-email"
    assert short.status_code == 422
    assert short.json()["type"] == "accounts/short-password"


async def test_a_deactivated_user_loses_the_session_and_cannot_sign_in(
    make_client: MakeClient, test_factory: AsyncSessionmaker
) -> None:
    user_id = await add_user(test_factory, email="saindo@ensaio.test", password="senha-boa-123")
    async with make_client(signed_in=False) as user:
        await sign_in(user, "saindo@ensaio.test", "senha-boa-123")
        async with make_client() as admin:
            changed = await admin.patch(f"{USERS}/{user_id}", json={"active": False})
        assert changed.status_code == 200
        assert changed.json()["active"] is False
        assert (await user.get("/api/auth/me")).status_code == 401
    async with make_client(signed_in=False) as again:
        assert (
            await again.post(LOGIN, json={"email": "saindo@ensaio.test", "password": "senha-boa-123"})
        ).status_code == 401


async def test_the_admin_can_promote_and_rename_another_user(
    make_client: MakeClient, test_factory: AsyncSessionmaker
) -> None:
    user_id = await add_user(test_factory, email="promovida@ensaio.test", password="senha-boa-123")
    async with make_client() as admin:
        response = await admin.patch(f"{USERS}/{user_id}", json={"name": "Nova Nome", "role": "admin"})
    assert response.status_code == 200
    assert response.json()["name"] == "Nova Nome"
    assert response.json()["role"] == "admin"


async def test_the_admin_cannot_deactivate_or_demote_himself(make_client: MakeClient) -> None:
    async with make_client() as admin:
        me = (await admin.get("/api/auth/me")).json()
        deactivate = await admin.patch(f"{USERS}/{me['id']}", json={"active": False})
        demote = await admin.patch(f"{USERS}/{me['id']}", json={"role": "user"})
        rename = await admin.patch(f"{USERS}/{me['id']}", json={"name": "Outro Nome"})
    assert deactivate.status_code == 409
    assert deactivate.json()["type"] == "accounts/self-lockout"
    assert demote.status_code == 409
    assert rename.status_code == 200


async def test_an_unknown_user_is_404(make_client: MakeClient) -> None:
    async with make_client() as admin:
        response = await admin.patch(f"{USERS}/999999", json={"name": "Ninguém"})
    assert response.status_code == 404
    assert response.json()["type"] == "accounts/not-found"


async def test_a_password_reset_ends_the_other_sessions_and_forces_a_new_password(
    make_client: MakeClient, test_factory: AsyncSessionmaker
) -> None:
    user_id = await add_user(test_factory, email="esquecida@ensaio.test", password="senha-velha-1")
    async with make_client(signed_in=False) as user:
        await sign_in(user, "esquecida@ensaio.test", "senha-velha-1")
        async with make_client() as admin:
            reset = await admin.post(f"{USERS}/{user_id}/password", json={"password": "senha-reset-1"})
        assert reset.status_code == 204
        assert (await user.get("/api/auth/me")).status_code == 401
    async with make_client(signed_in=False) as again:
        login = await again.post(LOGIN, json={"email": "esquecida@ensaio.test", "password": "senha-reset-1"})
    assert login.json()["mustChangePassword"] is True


async def test_an_admin_who_resets_his_own_password_keeps_this_device(make_client: MakeClient) -> None:
    async with make_client() as admin:
        me = (await admin.get("/api/auth/me")).json()
        response = await admin.post(f"{USERS}/{me['id']}/password", json={"password": "senha-propria-1"})
        assert response.status_code == 204
        # the admin must now change the password: the account screen still answers, the rest does not
        assert (await admin.get("/api/auth/me")).status_code == 200
        assert (await admin.get(USERS)).status_code == 403


async def test_a_reset_of_a_short_password_is_422(
    make_client: MakeClient, test_factory: AsyncSessionmaker
) -> None:
    user_id = await add_user(test_factory, email="curta@ensaio.test", password="senha-boa-123")
    async with make_client() as admin:
        response = await admin.post(f"{USERS}/{user_id}/password", json={"password": "curta"})
    assert response.status_code == 422
    assert response.json()["type"] == "accounts/short-password"


def test_the_role_enum_has_the_two_product_roles() -> None:
    assert {role.value for role in Role} == {"admin", "user"}

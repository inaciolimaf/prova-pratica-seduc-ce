"""`python -m api.cli create-admin`: the password is asked twice, the account is created, errors exit 1."""

import asyncio

import pytest
from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import create_async_engine
from sqlalchemy.pool import NullPool

from api import cli
from api.core.db import CONNECTION_LIMITS
from api.modules.auth import User

pytestmark = pytest.mark.integration


async def _emails_of(url: str, email: str) -> list[str]:
    engine = create_async_engine(url, poolclass=NullPool, connect_args={"server_settings": CONNECTION_LIMITS})
    try:
        async with engine.begin() as connection:
            rows = (await connection.execute(select(User.email).where(User.email == email))).scalars()
            found = list(rows)
            await connection.execute(delete(User).where(User.email == email))
            return found
    finally:
        await engine.dispose()


def _answers(monkeypatch: pytest.MonkeyPatch, *passwords: str) -> None:
    queue = iter(passwords)
    monkeypatch.setattr(cli, "getpass", lambda prompt: next(queue))


def test_create_admin_asks_the_password_twice_and_creates_the_account(
    migrated_schema: None,
    database_url: str,
    monkeypatch: pytest.MonkeyPatch,
    capsys: pytest.CaptureFixture[str],
) -> None:
    _answers(monkeypatch, "senha-do-cli-1", "senha-do-cli-1")
    code = cli.main(["create-admin", "--email", "Dona@Ensaio.test", "--name", "Dona"])
    assert code == 0
    assert "dona@ensaio.test criado" in capsys.readouterr().out
    assert asyncio.run(_emails_of(database_url, "dona@ensaio.test")) == ["dona@ensaio.test"]


def test_create_admin_refuses_two_different_passwords(
    migrated_schema: None, monkeypatch: pytest.MonkeyPatch
) -> None:
    _answers(monkeypatch, "senha-do-cli-1", "outra-senha-2")
    with pytest.raises(SystemExit, match="As senhas não conferem"):
        cli.main(["create-admin", "--email", "nao@ensaio.test", "--name", "Ninguém"])


def test_create_admin_exits_1_with_the_product_message_for_a_taken_email(
    migrated_schema: None,
    database_url: str,
    monkeypatch: pytest.MonkeyPatch,
    capsys: pytest.CaptureFixture[str],
) -> None:
    _answers(monkeypatch, "senha-do-cli-1", "senha-do-cli-1")
    assert cli.main(["create-admin", "--email", "repetida@ensaio.test", "--name", "A"]) == 0
    _answers(monkeypatch, "senha-do-cli-1", "senha-do-cli-1")
    assert cli.main(["create-admin", "--email", "repetida@ensaio.test", "--name", "B"]) == 1
    assert "Já existe um usuário com este e-mail." in capsys.readouterr().err
    asyncio.run(_emails_of(database_url, "repetida@ensaio.test"))


def test_the_password_is_never_an_argument() -> None:
    with pytest.raises(SystemExit):
        cli.build_parser().parse_args(["create-admin", "--email", "a@b.co", "--name", "A", "--password", "x"])

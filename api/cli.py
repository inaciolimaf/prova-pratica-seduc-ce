"""Operator commands: `python -m api.cli create-admin --email ... --name ...`.

In production, run it in the api container (Coolify: service `api` → Terminal). The password is asked twice on
the terminal without echo; it is never an argument, so it stays out of the shell history and the process list.
"""

from __future__ import annotations

import argparse
import asyncio
import sys
from collections.abc import Sequence
from getpass import getpass

from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from api.core.db import close, session_factory, transaction
from api.core.errors import AppError
from api.modules import auth


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(prog="python -m api.cli", description="Operator commands of the API.")
    commands = parser.add_subparsers(dest="command", required=True)
    create = commands.add_parser(
        "create-admin", help="Create an administrator (the password is typed twice)."
    )
    create.add_argument("--email", required=True, help="E-mail the administrator signs in with.")
    create.add_argument("--name", required=True, help="Name shown in the app.")
    return parser


def ask_password() -> str:
    first = getpass("Senha: ")
    if first != getpass("Repita a senha: "):
        raise SystemExit("As senhas não conferem.")
    return first


async def create_admin(
    email: str,
    name: str,
    password: str,
    open_session: async_sessionmaker[AsyncSession] | None = None,
) -> str:
    """Creates the administrator in one transaction and returns his e-mail. `open_session` is for tests."""
    try:
        async with transaction(open_session or session_factory()) as db_session:
            user = await auth.create_user(
                db_session,
                email=email,
                name=name,
                password=password,
                role=auth.Role.ADMIN,
                must_change_password=False,
            )
            return user.email
    finally:
        await close()


def main(argv: Sequence[str] | None = None) -> int:
    args = build_parser().parse_args(argv)
    password = ask_password()
    try:
        created = asyncio.run(create_admin(args.email, args.name, password))
    except AppError as error:
        print(error.detail, file=sys.stderr)
        return 1
    print(f"administrador {created} criado")
    return 0


if __name__ == "__main__":  # pragma: no cover (the module is run as a process, not imported)
    raise SystemExit(main())

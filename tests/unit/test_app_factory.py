"""The application is built by `create_app`, never at import time: importing it reads no `.env`."""

import importlib
import sys

import pytest


def test_importing_the_app_module_reads_no_environment(
    monkeypatch: pytest.MonkeyPatch, tmp_path_factory: pytest.TempPathFactory
) -> None:
    # A `.env` that production would refuse (no key): building the app at import time would raise here.
    cwd = tmp_path_factory.mktemp("dotenv")
    (cwd / ".env").write_text("ENVIRONMENT=production\n", encoding="utf-8")
    monkeypatch.chdir(cwd)
    monkeypatch.delenv("ENVIRONMENT", raising=False)
    monkeypatch.delitem(sys.modules, "api.core.main", raising=False)
    monkeypatch.delitem(sys.modules, "api.core.asgi", raising=False)

    importlib.import_module("api.core.main")


def test_the_served_application_lives_in_asgi_module() -> None:
    asgi = importlib.import_module("api.core.asgi")
    assert asgi.app.title == "Ensaio da Prova Prática"

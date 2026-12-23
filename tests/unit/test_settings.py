from pathlib import Path

import pytest

from api.core.config import EXAMPLE_API_KEY, REPO_ROOT, Settings, settings

VALID_KEY = "sk-or-v1-" + "a1b2c3d4" * 5


def _example_value() -> str:
    for line in (REPO_ROOT / ".env.example").read_text(encoding="utf-8").splitlines():
        if line.startswith("OPENROUTER_API_KEY="):
            return line.split("=", 1)[1].strip()
    raise AssertionError(".env.example has no OPENROUTER_API_KEY line")


def test_example_placeholder_is_the_one_in_env_example() -> None:
    assert _example_value() == EXAMPLE_API_KEY


def test_development_starts_without_key(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("ENVIRONMENT", "development")
    cfg = Settings()
    assert cfg.environment == "development"
    assert cfg.openrouter_api_key is None
    assert cfg.llm_model == "deepseek/deepseek-v4-flash"
    assert cfg.llm_provider == "deepinfra"
    assert cfg.data_path.name == "themes-and-syllabus.json"
    assert cfg.data_path.exists()


def test_production_refuses_missing_key(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("ENVIRONMENT", "production")
    with pytest.raises(ValueError, match="OPENROUTER_API_KEY is required"):
        Settings()


def test_production_refuses_short_key(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("ENVIRONMENT", "production")
    monkeypatch.setenv("OPENROUTER_API_KEY", "sk-short")
    with pytest.raises(ValueError, match="shorter than 32"):
        Settings()


def test_production_refuses_the_example_placeholder(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("ENVIRONMENT", "production")
    monkeypatch.setenv("OPENROUTER_API_KEY", _example_value())
    with pytest.raises(ValueError, match="placeholder"):
        Settings()


def test_production_accepts_a_real_key(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("ENVIRONMENT", "production")
    monkeypatch.setenv("OPENROUTER_API_KEY", VALID_KEY)
    cfg = Settings()
    assert cfg.openrouter_api_key is not None
    assert cfg.openrouter_api_key.get_secret_value() == VALID_KEY


def test_settings_is_read_once_and_reads_the_environment(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("LLM_MODEL", "some/other-model")
    assert settings().llm_model == "some/other-model"
    assert settings() is settings()


def test_relative_data_path_is_read_from_the_repository_root(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("DATA_PATH", "data/themes-and-syllabus.json")
    assert Settings().data_path == REPO_ROOT / "data" / "themes-and-syllabus.json"


def test_data_path_can_be_moved(monkeypatch: pytest.MonkeyPatch, tmp_path: Path) -> None:
    target = tmp_path / "data.json"
    monkeypatch.setenv("DATA_PATH", str(target))
    assert Settings().data_path == target


def test_references_and_cache_paths_default_to_the_repository(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("REFERENCES_PATH", raising=False)
    monkeypatch.delenv("CONTENT_CACHE_PATH", raising=False)
    cfg = Settings()
    assert cfg.references_path == REPO_ROOT / "data" / "references.json"
    assert cfg.content_cache_path == REPO_ROOT / "var" / "content-cache"


def test_references_and_cache_paths_can_be_moved(monkeypatch: pytest.MonkeyPatch, tmp_path: Path) -> None:
    monkeypatch.setenv("REFERENCES_PATH", "data/other.json")
    monkeypatch.setenv("CONTENT_CACHE_PATH", str(tmp_path / "cache"))
    cfg = Settings()
    assert cfg.references_path == REPO_ROOT / "data" / "other.json"
    assert cfg.content_cache_path == tmp_path / "cache"


def test_production_refuses_the_local_database_default(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("DATABASE_URL", raising=False)
    monkeypatch.setenv("ENVIRONMENT", "production")
    monkeypatch.setenv("OPENROUTER_API_KEY", VALID_KEY)
    with pytest.raises(ValueError, match="DATABASE_URL is required"):
        Settings()


def test_production_accepts_its_own_database_url(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("ENVIRONMENT", "production")
    monkeypatch.setenv("OPENROUTER_API_KEY", VALID_KEY)
    monkeypatch.setenv("DATABASE_URL", "postgresql+asyncpg://ensaio:not-the-default@db:5432/ensaio")
    cfg = Settings()
    assert cfg.database_url.endswith("@db:5432/ensaio")


def test_session_cookie_is_secure_only_in_production(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("ENVIRONMENT", "development")
    assert Settings().secure_cookies is False
    monkeypatch.setenv("ENVIRONMENT", "production")
    monkeypatch.setenv("OPENROUTER_API_KEY", VALID_KEY)
    monkeypatch.setenv("DATABASE_URL", "postgresql+asyncpg://ensaio:not-the-default@db:5432/ensaio")
    assert Settings().secure_cookies is True


def test_session_cookie_secure_can_be_set_explicitly(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("ENVIRONMENT", "development")
    monkeypatch.setenv("SESSION_COOKIE_SECURE", "true")
    assert Settings().secure_cookies is True


def test_the_database_session_factory_is_built_without_connecting(monkeypatch: pytest.MonkeyPatch) -> None:
    from api.core import db

    monkeypatch.setenv("DATABASE_URL", "postgresql+asyncpg://ensaio:ensaio@127.0.0.1:1/ensaio_test")
    settings.cache_clear()
    assert db.factory() is db.factory()  # one factory per process
    settings.cache_clear()

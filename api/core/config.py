"""Settings from environment variables. Read once; `settings.cache_clear()` in tests.

No secret has a default value. With `ENVIRONMENT=production` loading refuses a missing, short or example
OpenRouter key before any port opens. In development without a key the panel endpoints answer 503 instead (the
plan review and the evaluation prompt for another AI still work).
"""

from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import SecretStr, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

Environment = Literal["development", "production", "test"]

REPO_ROOT = Path(__file__).resolve().parents[2]
DEFAULT_DATA_PATH = REPO_ROOT / "data" / "themes-and-syllabus.json"
DEFAULT_REFERENCES_PATH = REPO_ROOT / "data" / "references.json"
DEFAULT_CONTENT_CACHE_PATH = REPO_ROOT / "var" / "content-cache"

#: Minimum length of the OpenRouter key in production.
MIN_KEY_LENGTH = 32

#: The placeholder shipped in `.env.example`. Production refuses it. A test checks it matches the file.
EXAMPLE_API_KEY = "sk-or-v1-replace-with-your-own-key-0000000000"
#: The local compose database (its password is public: the compose file is versioned). Production refuses it.
DEV_DATABASE_URL = "postgresql+asyncpg://ensaio:ensaio@localhost:5438/ensaio"


class Settings(BaseSettings):
    """The process settings."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        frozen=True,
        populate_by_name=True,
    )

    environment: Environment = "development"
    #: Key of OpenRouter. No default, on purpose: without it the panel is off (503).
    openrouter_api_key: SecretStr | None = None
    llm_model: str = "deepseek/deepseek-v4-flash"
    #: Preferred OpenRouter provider; empty string lets OpenRouter choose.
    llm_provider: str = "deepinfra"
    #: The subjects and themes file (the only content source).
    data_path: Path = DEFAULT_DATA_PATH
    #: Curated references the generated content may cite (the only source of citations).
    references_path: Path = DEFAULT_REFERENCES_PATH
    #: Where generated study guides and model lessons are kept (one JSON file per item, git-ignored).
    content_cache_path: Path = DEFAULT_CONTENT_CACHE_PATH
    #: SQLAlchemy URL of Postgres (asyncpg). Production refuses the local compose default.
    database_url: str = DEV_DATABASE_URL
    #: `Secure` on the session cookie. None means: on in production, off elsewhere (plain http on localhost).
    session_cookie_secure: bool | None = None

    @field_validator("data_path", "references_path", "content_cache_path")
    @classmethod
    def _relative_to_repo(cls, value: Path) -> Path:
        return value if value.is_absolute() else REPO_ROOT / value

    @property
    def secure_cookies(self) -> bool:
        if self.session_cookie_secure is not None:
            return self.session_cookie_secure
        return self.environment == "production"

    @model_validator(mode="after")
    def _production_database(self) -> "Settings":
        if self.environment == "production" and self.database_url == DEV_DATABASE_URL:
            raise ValueError("DATABASE_URL is required when ENVIRONMENT=production (not the local default)")
        return self

    @model_validator(mode="after")
    def _production_key(self) -> "Settings":
        if self.environment != "production":
            return self
        if self.openrouter_api_key is None or not self.openrouter_api_key.get_secret_value():
            raise ValueError("OPENROUTER_API_KEY is required when ENVIRONMENT=production")
        value = self.openrouter_api_key.get_secret_value()
        if len(value) < MIN_KEY_LENGTH:
            raise ValueError(f"OPENROUTER_API_KEY is shorter than {MIN_KEY_LENGTH} characters")
        if value == EXAMPLE_API_KEY:
            raise ValueError("OPENROUTER_API_KEY equals the .env.example placeholder")
        return self


@lru_cache(maxsize=1)
def settings() -> Settings:
    """The process settings, read once."""
    return Settings()

"""The migrations and the models agree, and the schema goes up and down (the `migrated_schema` fixture)."""

import pytest
from alembic import command

from tests.integration.conftest import _alembic_config

pytestmark = pytest.mark.integration


def test_the_models_have_no_change_the_migrations_do_not_make(
    migrated_schema: None, database_url: str
) -> None:
    command.check(_alembic_config(database_url))

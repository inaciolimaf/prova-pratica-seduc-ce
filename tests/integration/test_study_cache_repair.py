"""A stored item that no longer checks is treated as missing: GET says not generated, POST makes it again."""

import json

import pytest

from api.core.config import settings
from api.infra.llm.fake import FakeLLM
from api.modules.catalog import allowed_references, load_catalog, load_references, resolve_topic
from api.modules.study.cached import item_key
from api.modules.study.prompts import GUIDE_VERSION
from tests.factories import TOPIC_PATH, guide_answer
from tests.integration.support import MakeClient

pytestmark = pytest.mark.integration


def _guide_key() -> str:
    cfg = settings()
    subjects = load_catalog(cfg.data_path)
    topic = resolve_topic(subjects, "Matemática", "t2018", 0)
    allowed = allowed_references(subjects, load_references(cfg.references_path), "Matemática")
    return item_key("study", topic, allowed, GUIDE_VERSION)


def _store(key: str, text: str) -> None:
    path = settings().content_cache_path / f"{key}.json"
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8")


async def test_a_stored_item_that_no_longer_checks_is_not_found_by_get(make_client: MakeClient) -> None:
    _store(_guide_key(), '{"essentials": "quebrado"}')
    async with make_client(None) as client:
        response = await client.get(f"{TOPIC_PATH}/study")
    assert response.status_code == 404
    assert response.json()["type"] == "not-generated"


async def test_post_regenerates_an_invalid_stored_item_and_overwrites_it(make_client: MakeClient) -> None:
    _store(_guide_key(), "não é json")
    fake = FakeLLM([json.dumps(guide_answer())])
    async with make_client(fake) as client:
        made = await client.post(f"{TOPIC_PATH}/study")
        read = await client.get(f"{TOPIC_PATH}/study")
    assert made.status_code == 200
    assert len(fake.prompts) == 1
    assert read.status_code == 200
    assert read.json()["essentials"] == made.json()["essentials"]

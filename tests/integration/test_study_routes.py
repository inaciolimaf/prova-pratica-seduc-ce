import asyncio
import json
import os
from pathlib import Path

import pytest

from api.infra.llm import LLMRateLimitedError, LLMUnavailableError
from api.infra.llm.fake import FakeLLM
from tests.factories import TOPIC_PATH, guide_answer, lesson_answer
from tests.integration.support import MakeClient

pytestmark = pytest.mark.integration

GUIDE_TEXT = json.dumps(guide_answer())
LESSON_TEXT = json.dumps(lesson_answer())
UNKNOWN_TOPIC = "/api/topics/Matemática/t2018/99"


async def test_the_guide_is_not_generated_until_asked_and_needs_no_key(make_client: MakeClient) -> None:
    async with make_client(None) as client:
        response = await client.get(f"{TOPIC_PATH}/study")
    assert response.status_code == 404
    assert response.json()["type"] == "not-generated"
    assert response.headers["content-type"] == "application/problem+json"


async def test_post_makes_the_guide_with_curated_references_only(make_client: MakeClient) -> None:
    fake = FakeLLM([GUIDE_TEXT])
    async with make_client(fake) as client:
        response = await client.post(f"{TOPIC_PATH}/study")
    assert response.status_code == 200
    body = response.json()
    assert body["topic"] == {
        "subject": "Matemática",
        "kind": "t2018",
        "index": 0,
        "text": body["topic"]["text"],
    }
    assert body["topic"]["text"]
    assert len(body["essentials"]) == 3
    assert len(body["keyConcepts"]) == 4
    assert len(body["commonMistakes"]) == 3
    assert len(body["likelyQuestions"]) == 3
    assert body["everydayExample"]
    # the made-up id is dropped; the two real ones come back resolved to their citations
    assert [item["id"] for item in body["references"]] == ["iezzi-fundamentos", "bncc"]
    assert all(item["citation"] for item in body["references"])
    assert body["generatedAt"].endswith(("Z", "+00:00"))


async def test_the_cached_guide_is_read_back_and_costs_no_second_model_call(make_client: MakeClient) -> None:
    fake = FakeLLM([GUIDE_TEXT])
    async with make_client(fake) as client:
        made = await client.post(f"{TOPIC_PATH}/study")
        read = await client.get(f"{TOPIC_PATH}/study")
        again = await client.post(f"{TOPIC_PATH}/study")
    assert made.status_code == read.status_code == again.status_code == 200
    assert read.json() == made.json() == again.json()
    assert len(fake.prompts) == 1


async def test_an_invalid_guide_is_asked_again_once_then_answered(make_client: MakeClient) -> None:
    fake = FakeLLM(["isto não é json", GUIDE_TEXT])
    async with make_client(fake) as client:
        response = await client.post(f"{TOPIC_PATH}/study")
    assert response.status_code == 200
    assert len(fake.prompts) == 2


async def test_a_guide_that_breaks_the_counts_twice_is_502(make_client: MakeClient) -> None:
    too_few = json.dumps(guide_answer(essentials=["um só parágrafo"]))
    async with make_client(FakeLLM([too_few, too_few])) as client:
        response = await client.post(f"{TOPIC_PATH}/study")
    assert response.status_code == 502
    assert response.json()["type"] == "invalid-answer"


async def test_a_guide_citing_no_allowed_reference_is_refused(make_client: MakeClient) -> None:
    made_up = json.dumps(guide_answer(referenceIds=["inventada", "outra-inventada"]))
    async with make_client(FakeLLM([made_up, made_up])) as client:
        response = await client.post(f"{TOPIC_PATH}/study")
    assert response.status_code == 502


async def test_concurrent_requests_for_one_topic_generate_once(make_client: MakeClient) -> None:
    fake = FakeLLM([GUIDE_TEXT])  # a second generation would run out of answers and fail
    async with make_client(fake, overlapping=True) as client:
        first, second = await asyncio.gather(
            client.post(f"{TOPIC_PATH}/study"), client.post(f"{TOPIC_PATH}/study")
        )
    assert first.status_code == second.status_code == 200
    assert first.json() == second.json()
    assert len(fake.prompts) == 1


async def test_posting_without_a_key_is_503_in_portuguese_until_it_is_cached(make_client: MakeClient) -> None:
    async with make_client(None) as client:
        response = await client.post(f"{TOPIC_PATH}/study")
    assert response.status_code == 503
    assert response.json()["type"] == "ai-not-configured"
    assert "OPENROUTER_API_KEY" in response.json()["detail"]


async def test_model_failures_map_to_503_and_429(make_client: MakeClient) -> None:
    async with make_client(FakeLLM([LLMUnavailableError("down")])) as client:
        unavailable = await client.post(f"{TOPIC_PATH}/study")
    async with make_client(FakeLLM([LLMRateLimitedError("slow")])) as client:
        limited = await client.post(f"{TOPIC_PATH}/model-lesson")
    assert unavailable.status_code == 503
    assert unavailable.json()["type"] == "ai-unavailable"
    assert limited.status_code == 429


async def test_an_unknown_topic_or_subject_is_404_in_portuguese(make_client: MakeClient) -> None:
    async with make_client(FakeLLM([])) as client:
        topic = await client.get(UNKNOWN_TOPIC + "/study")
        subject = await client.post("/api/topics/Culinária/t2018/0/study")
        kind = await client.get("/api/topics/Matemática/outro/0/study")
    assert topic.status_code == 404
    assert topic.json()["type"] == "topic-not-found"
    assert subject.status_code == 404
    assert subject.json()["type"] == "subject-not-found"
    assert kind.status_code == 422  # the kind is one of two words, checked by the path


async def test_the_model_lesson_is_not_generated_until_asked(make_client: MakeClient) -> None:
    async with make_client(None) as client:
        response = await client.get(f"{TOPIC_PATH}/model-lesson")
    assert response.status_code == 404
    assert response.json()["type"] == "not-generated"


async def test_post_makes_the_model_lesson_with_a_resolved_reference_text(make_client: MakeClient) -> None:
    fake = FakeLLM([LESSON_TEXT])
    async with make_client(fake) as client:
        made = await client.post(f"{TOPIC_PATH}/model-lesson")
        read = await client.get(f"{TOPIC_PATH}/model-lesson")
        again = await client.post(f"{TOPIC_PATH}/model-lesson")
    assert made.status_code == 200
    body = made.json()
    assert body["cut"]
    assert body["plan"]["references"].startswith("LIMA, Elon Lages")
    assert body["script"][0] == {
        "fromMin": 0,
        "toMin": 2,
        "phase": "abertura",
        "say": "Bom dia.",
        "board": "Título",
    }
    assert body["board"] == {"left": "Definição", "center": "Exemplo", "right": "Exercícios"}
    assert len(body["whyItWorks"]) == 2
    assert read.json() == body == again.json()
    assert len(fake.prompts) == 1


async def test_a_lesson_script_with_a_gap_is_asked_again_then_refused(make_client: MakeClient) -> None:
    gap = lesson_answer()
    gap["script"][1]["fromMin"] = 3  # 2 to 3 is nobody's
    text = json.dumps(gap)
    async with make_client(FakeLLM([text, text])) as client:
        response = await client.post(f"{TOPIC_PATH}/model-lesson")
    assert response.status_code == 502


async def test_a_lesson_script_that_stops_short_of_twenty_minutes_is_refused(make_client: MakeClient) -> None:
    short = lesson_answer()
    short["script"][-1]["toMin"] = 19
    text = json.dumps(short)
    async with make_client(FakeLLM([text, text])) as client:
        response = await client.post(f"{TOPIC_PATH}/model-lesson")
    assert response.status_code == 502


async def test_a_lesson_needs_at_least_one_allowed_reference(make_client: MakeClient) -> None:
    none_allowed = json.dumps(lesson_answer(referenceIds=["nao-existe"]))
    async with make_client(FakeLLM([none_allowed, none_allowed])) as client:
        response = await client.post(f"{TOPIC_PATH}/model-lesson")
    assert response.status_code == 502


async def test_concurrent_lessons_generate_once_and_no_key_is_503(make_client: MakeClient) -> None:
    fake = FakeLLM([LESSON_TEXT])
    async with make_client(fake, overlapping=True) as client:
        first, second = await asyncio.gather(
            client.post(f"{TOPIC_PATH}/model-lesson"), client.post(f"{TOPIC_PATH}/model-lesson")
        )
    assert first.status_code == second.status_code == 200
    assert len(fake.prompts) == 1
    # another topic: the one above is cached already, and a cached item needs no key
    async with make_client(None) as client:
        response = await client.post("/api/topics/Matemática/t2018/1/model-lesson")
    assert response.status_code == 503


def _cached_files() -> list[Path]:
    return list(Path(os.environ["CONTENT_CACHE_PATH"]).rglob("*.json"))


async def test_the_cache_is_written_under_the_content_cache_path(make_client: MakeClient) -> None:
    async with make_client(FakeLLM([GUIDE_TEXT])) as client:
        await client.post(f"{TOPIC_PATH}/study")
    files = _cached_files()
    assert len(files) == 1
    assert files[0].parent.name == "study"
    assert "generatedAt" in files[0].read_text(encoding="utf-8")

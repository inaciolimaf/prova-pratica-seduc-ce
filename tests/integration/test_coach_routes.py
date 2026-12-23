import json

import pytest

from api.infra.llm import LLMRateLimitedError, LLMUnavailableError
from api.infra.llm.fake import FakeLLM
from tests.factories import lesson, plan_step_answer
from tests.integration.support import MakeClient

pytestmark = pytest.mark.integration


def _body(**overrides: object) -> dict[str, object]:
    body: dict[str, object] = {"context": lesson(), "step": "cut", "notes": ""}
    body.update(overrides)
    return body


async def test_a_plan_step_gets_a_suggestion_with_tips_and_options(make_client: MakeClient) -> None:
    fake = FakeLLM([json.dumps(plan_step_answer())])
    async with make_client(fake) as client:
        response = await client.post("/api/coach/plan-step", json=_body(notes="Frações"))
    assert response.status_code == 200
    assert response.json() == {
        "suggestion": "Frações equivalentes em 20 minutos.",
        "tips": ["Escolha um tema pequeno.", "Cabe no tempo."],
        "options": ["Outra opção."],
    }
    assert "O QUE ELA JÁ ESCREVEU NESTE CAMPO: Frações" in fake.prompts[0]


async def test_empty_notes_are_said_to_the_model(make_client: MakeClient) -> None:
    fake = FakeLLM([json.dumps(plan_step_answer())])
    async with make_client(fake) as client:
        await client.post("/api/coach/plan-step", json=_body())
    assert "(nada ainda)" in fake.prompts[0]


async def test_the_references_step_is_built_only_from_the_curated_citations(make_client: MakeClient) -> None:
    answer = plan_step_answer(
        suggestion="Texto inventado pelo modelo",
        options=["alternativa inventada"],
        referenceIds=["lima-matematica-em", "inventada", "bncc"],
    )
    fake = FakeLLM([json.dumps(answer)])
    async with make_client(fake) as client:
        response = await client.post(
            "/api/coach/plan-step", json=_body(step="references", notes="qualquer coisa")
        )
    assert response.status_code == 200
    body = response.json()
    assert body["suggestion"].splitlines()[0].startswith("LIMA, Elon Lages")
    assert "inventad" not in body["suggestion"]
    assert len(body["suggestion"].splitlines()) == 2
    assert body["options"] == []
    assert "REFERÊNCIAS PERMITIDAS" in fake.prompts[0]
    assert "- iezzi-fundamentos:" in fake.prompts[0]


async def test_a_references_step_with_no_allowed_id_is_asked_again_then_502(make_client: MakeClient) -> None:
    none = json.dumps(plan_step_answer(referenceIds=["inventada"]))
    async with make_client(FakeLLM([none, none])) as client:
        response = await client.post("/api/coach/plan-step", json=_body(step="references"))
    assert response.status_code == 502


async def test_a_references_step_for_an_unknown_subject_is_404(make_client: MakeClient) -> None:
    body = _body(step="references")
    body["context"] = lesson(subject="Culinária")
    async with make_client(FakeLLM([])) as client:
        response = await client.post("/api/coach/plan-step", json=body)
    assert response.status_code == 404
    assert response.json()["type"] == "subject-not-found"


async def test_an_answer_with_one_tip_is_asked_again_then_502(make_client: MakeClient) -> None:
    one_tip = json.dumps(plan_step_answer(tips=["só uma"]))
    async with make_client(FakeLLM([one_tip, one_tip])) as client:
        response = await client.post("/api/coach/plan-step", json=_body())
    assert response.status_code == 502


async def test_an_answer_that_is_not_json_is_asked_again_then_answered(make_client: MakeClient) -> None:
    fake = FakeLLM(["sem json", json.dumps(plan_step_answer())])
    async with make_client(fake) as client:
        response = await client.post("/api/coach/plan-step", json=_body())
    assert response.status_code == 200
    assert len(fake.prompts) == 2


async def test_an_empty_suggestion_is_refused(make_client: MakeClient) -> None:
    empty = json.dumps(plan_step_answer(suggestion=""))
    async with make_client(FakeLLM([empty, empty])) as client:
        response = await client.post("/api/coach/plan-step", json=_body())
    assert response.status_code == 502


async def test_the_coach_maps_model_failures_and_a_missing_key(make_client: MakeClient) -> None:
    async with make_client(FakeLLM([LLMRateLimitedError("x")])) as client:
        limited = await client.post("/api/coach/plan-step", json=_body())
    async with make_client(None) as client:
        missing = await client.post("/api/coach/plan-step", json=_body())
    assert limited.status_code == 429
    assert missing.status_code == 503
    assert missing.json()["type"] == "coach-not-configured"
    assert "OPENROUTER_API_KEY" in missing.json()["detail"]


async def test_an_unknown_step_is_refused_before_any_call(make_client: MakeClient) -> None:
    fake = FakeLLM([])
    async with make_client(fake) as client:
        response = await client.post("/api/coach/plan-step", json=_body(step="nota"))
    assert response.status_code == 422
    assert fake.prompts == []


async def test_an_unavailable_model_is_503_for_the_coach(make_client: MakeClient) -> None:
    async with make_client(FakeLLM([LLMUnavailableError("down")])) as client:
        response = await client.post("/api/coach/plan-step", json=_body())
    assert response.status_code == 503
    assert response.json()["type"] == "coach-unavailable"

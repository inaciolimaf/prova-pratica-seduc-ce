import json

import pytest

from api.infra.llm import LLMUnavailableError
from api.infra.llm.fake import FakeLLM
from tests.factories import DRILL_QUESTION_ANSWER, DRILL_TRANSCRIPT, drill_feedback_answer, lesson
from tests.integration.support import MakeClient

pytestmark = pytest.mark.integration


def _drill(**overrides: object) -> dict[str, object]:
    body: dict[str, object] = {
        "context": lesson(),
        "drill": "intro",
        "transcript": DRILL_TRANSCRIPT,
        "durationSec": 150,
    }
    body.update(overrides)
    return body


async def test_drill_feedback_comes_back_in_the_drill_shape(make_client: MakeClient) -> None:
    fake = FakeLLM([json.dumps(drill_feedback_answer())])
    async with make_client(fake) as client:
        response = await client.post("/api/panel/drill-feedback", json=_drill())
    assert response.status_code == 200
    assert response.json() == {
        "verdict": "quase",
        "strengths": ["Voz clara."],
        "fixes": [{"problem": "Faltou o exemplo.", "how": "Por exemplo, meia pizza."}],
        "nextTry": "Diga o exemplo logo no início.",
    }
    prompt = fake.prompts[0]
    assert "TREINO: a introdução da aula" in prompt
    assert "DURAÇÃO: 02:30 (limite 03:00)" in prompt
    assert "PERGUNTA DA BANCA (só no treino de resposta): (não se aplica)" in prompt


async def test_the_verdict_is_read_in_any_case(make_client: MakeClient) -> None:
    answer = drill_feedback_answer(verdict="  BOM ")
    async with make_client(FakeLLM([json.dumps(answer)])) as client:
        response = await client.post("/api/panel/drill-feedback", json=_drill())
    assert response.status_code == 200
    assert response.json()["verdict"] == "bom"


async def test_a_short_transcript_is_refused_before_any_model_call(make_client: MakeClient) -> None:
    fake = FakeLLM([])
    async with make_client(fake) as client:
        response = await client.post("/api/panel/drill-feedback", json=_drill(transcript="muito curta"))
    assert response.status_code == 422
    assert response.json()["detail"] == "A transcrição precisa ter pelo menos 25 palavras."
    assert fake.prompts == []


async def test_the_answer_drill_needs_the_panel_question(make_client: MakeClient) -> None:
    async with make_client(FakeLLM([])) as client:
        response = await client.post("/api/panel/drill-feedback", json=_drill(drill="answer"))
    assert response.status_code == 422
    assert response.json()["type"] == "validation"


async def test_the_answer_drill_sends_the_question_to_the_model(make_client: MakeClient) -> None:
    fake = FakeLLM([json.dumps(drill_feedback_answer())])
    body = _drill(drill="answer", question="Como verifica a aprendizagem?", durationSec=0)
    async with make_client(fake) as client:
        response = await client.post("/api/panel/drill-feedback", json=body)
    assert response.status_code == 200
    assert "PERGUNTA DA BANCA (só no treino de resposta): Como verifica a aprendizagem?" in fake.prompts[0]
    assert "DURAÇÃO: não medida (limite 02:00)" in fake.prompts[0]


async def test_an_invalid_feedback_is_asked_again_then_502(make_client: MakeClient) -> None:
    bad = json.dumps(drill_feedback_answer(verdict="talvez"))
    async with make_client(FakeLLM([bad, bad])) as client:
        response = await client.post("/api/panel/drill-feedback", json=_drill())
    assert response.status_code == 502


async def test_the_feedback_needs_at_least_one_strength_and_one_fix(make_client: MakeClient) -> None:
    bad = json.dumps(drill_feedback_answer(strengths=[]))
    async with make_client(FakeLLM([bad, bad])) as client:
        response = await client.post("/api/panel/drill-feedback", json=_drill())
    assert response.status_code == 502


async def test_drill_question_returns_one_question_from_the_panel(make_client: MakeClient) -> None:
    fake = FakeLLM([json.dumps(DRILL_QUESTION_ANSWER)])
    async with make_client(fake) as client:
        response = await client.post("/api/panel/drill-question", json=lesson())
    assert response.status_code == 200
    assert response.json() == DRILL_QUESTION_ANSWER
    assert "DISCIPLINA: Matemática" in fake.prompts[0]


async def test_drill_question_retries_once_and_maps_model_errors(make_client: MakeClient) -> None:
    async with make_client(FakeLLM(["nada", json.dumps(DRILL_QUESTION_ANSWER)])) as client:
        ok = await client.post("/api/panel/drill-question", json=lesson())
    async with make_client(FakeLLM([LLMUnavailableError("x")])) as client:
        down = await client.post("/api/panel/drill-question", json=lesson())
    async with make_client(FakeLLM(["nada", '{"who": "x"}'])) as client:
        broken = await client.post("/api/panel/drill-question", json=lesson())
    async with make_client(None) as client:
        missing = await client.post("/api/panel/drill-question", json=lesson())
    assert ok.status_code == 200
    assert down.status_code == 503
    assert broken.status_code == 502
    assert missing.status_code == 503

"""Free text that goes into a paid prompt is capped; a coach step checks its subject on every step."""

import json

import pytest

from api.infra.llm.fake import FakeLLM
from tests.factories import DRILL_TRANSCRIPT, drill_feedback_answer, lesson, plan_step_answer
from tests.integration.support import MakeClient

pytestmark = pytest.mark.integration


async def test_notes_longer_than_2000_characters_are_refused_in_portuguese(make_client: MakeClient) -> None:
    body = {"context": lesson(), "step": "cut", "notes": "x" * 2001}
    async with make_client(FakeLLM([json.dumps(plan_step_answer())])) as client:
        response = await client.post("/api/coach/plan-step", json=body)
    assert response.status_code == 422
    assert response.headers["content-type"] == "application/problem+json"
    assert response.json()["title"] == "Requisição inválida"


async def test_a_drill_transcript_longer_than_20000_characters_is_refused(make_client: MakeClient) -> None:
    body = {
        "context": lesson(),
        "drill": "intro",
        "transcript": DRILL_TRANSCRIPT * 1000,
        "durationSec": 0,
    }
    async with make_client(FakeLLM([json.dumps(drill_feedback_answer())])) as client:
        response = await client.post("/api/panel/drill-feedback", json=body)
    assert response.status_code == 422


async def test_a_coach_step_with_an_unknown_subject_is_404_on_every_step(make_client: MakeClient) -> None:
    context = lesson(subject="Disciplina inventada")
    async with make_client(FakeLLM([json.dumps(plan_step_answer())])) as client:
        response = await client.post("/api/coach/plan-step", json={"context": context, "step": "cut"})
    assert response.status_code == 404
    assert response.json()["type"] == "subject-not-found"

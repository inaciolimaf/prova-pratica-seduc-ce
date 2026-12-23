"""The generation functions on their own (no route): the prompt they send and the item they return."""

import json
from datetime import UTC, datetime

import pytest

from api.infra.llm.fake import FakeLLM
from api.modules.catalog import ReferenceDto, TopicDto
from api.modules.coach.prompts import plan_step_prompt
from api.modules.coach.schemas import PlanStepRequest
from api.modules.coach.step import plan_step
from api.modules.panel.drills.feedback import parse_feedback
from api.modules.study.guide import generate_guide
from api.modules.study.lesson import _citations, generate_lesson
from tests.factories import drill_feedback_answer, guide_answer, lesson, lesson_answer, plan_step_answer

TOPIC = TopicDto(subject="Matemática", kind="t2018", index=0, text="Frações")
ALLOWED = (
    ReferenceDto(id="bncc", citation="BNCC."),
    ReferenceDto(id="lima-matematica-em", citation="LIMA."),
)
NOW = datetime(2026, 12, 23, tzinfo=UTC)


async def test_generate_guide_sends_the_allowed_ids_and_returns_the_guide() -> None:
    fake = FakeLLM([json.dumps(guide_answer(referenceIds=["lima-matematica-em"]))])
    guide = await generate_guide(fake, TOPIC, ALLOWED, NOW)
    assert [item.id for item in guide.references] == ["lima-matematica-em"]
    assert guide.topic == TOPIC
    assert guide.generated_at == NOW
    assert "- lima-matematica-em: LIMA." in fake.prompts[0]
    assert "Frações" in fake.prompts[0]


async def test_generate_lesson_joins_every_resolved_citation_in_the_plan() -> None:
    fake = FakeLLM([json.dumps(lesson_answer(referenceIds=["lima-matematica-em", "bncc"]))])
    lesson_item = await generate_lesson(fake, TOPIC, ALLOWED)
    assert lesson_item.plan.references == "LIMA.\nBNCC."
    assert "- bncc: BNCC." in fake.prompts[0]


def test_the_citations_of_a_plan_are_one_per_line() -> None:
    assert _citations([ReferenceDto(id="a", citation="A."), ReferenceDto(id="b", citation="B.")]) == "A.\nB."


async def test_plan_step_builds_the_prompt_and_returns_the_suggestion() -> None:
    body = PlanStepRequest.model_validate({"context": lesson(), "step": "objectives", "notes": "Somar"})
    fake = FakeLLM([json.dumps(plan_step_answer())])
    step = await plan_step(fake, body, ())
    assert step.suggestion == "Frações equivalentes em 20 minutos."
    assert fake.prompts[0] == plan_step_prompt(body.context, "objectives", "Somar", ())


@pytest.mark.parametrize("verdict", [5, None, ["bom"]])
def test_a_verdict_that_is_not_text_is_not_accepted(verdict: object) -> None:
    assert parse_feedback(json.dumps(drill_feedback_answer(verdict=verdict))) is None

"""The model lesson: the model's answer read leniently, checked by `LessonDto` (counts, non-empty texts, the
0-20 script). References by id, as in the guide."""

from typing import Annotated

from pydantic import BeforeValidator, Field, ValidationError

from api.core.schema import CamelModel
from api.infra.llm import LLMClient, ask_json
from api.infra.llm.json_answer import ModelIds, ModelMinute, ModelText, model_object, rejected, text_list
from api.modules.catalog import ReferenceDto, TopicDto, cite
from api.modules.study.errors import LLM_ERRORS
from api.modules.study.prompts import lesson_prompt
from api.modules.study.schemas import (
    BoardDto,
    LessonDto,
    Phase,
    PlanDto,
    ScriptSegmentDto,
    canonical_phase,
)

MAX_REFERENCES = 3


class ModelPlan(CamelModel):
    objectives: ModelText = ""
    content: ModelText = ""
    methodology: ModelText = ""
    assessment: ModelText = ""


class ModelSegment(CamelModel):
    from_min: ModelMinute
    to_min: ModelMinute
    phase: Annotated[Phase, BeforeValidator(canonical_phase)]
    say: ModelText = ""
    board: ModelText = ""


class ModelBoard(CamelModel):
    left: ModelText = ""
    center: ModelText = ""
    right: ModelText = ""


class ModelLesson(CamelModel):
    cut: ModelText = ""
    plan: ModelPlan
    reference_ids: ModelIds = Field(default_factory=list)
    script: list[ModelSegment] = Field(min_length=1)
    board: ModelBoard
    why_it_works: Annotated[list[str], text_list(2, 4)]


def _citations(references: list[ReferenceDto]) -> str:
    return "\n".join(item.citation for item in references)


def _lesson(answer: ModelLesson, topic: TopicDto, chosen: list[ReferenceDto]) -> LessonDto:
    plan = answer.plan
    segments = sorted(answer.script, key=lambda segment: (segment.from_min, segment.to_min))
    return LessonDto(
        topic=topic,
        cut=answer.cut,
        plan=PlanDto(
            objectives=plan.objectives,
            content=plan.content,
            methodology=plan.methodology,
            assessment=plan.assessment,
            references=_citations(chosen),
        ),
        script=[ScriptSegmentDto.model_validate(s.model_dump()) for s in segments],
        board=BoardDto.model_validate(answer.board.model_dump()),
        why_it_works=answer.why_it_works,
    )


def parse_lesson(text: str, topic: TopicDto, allowed: tuple[ReferenceDto, ...]) -> LessonDto | None:
    raw = model_object(text, "model-lesson")
    if raw is None:
        return None
    try:
        answer = ModelLesson.model_validate(raw)
    except ValidationError as error:
        rejected("model-lesson", error)
        return None
    chosen = cite(allowed, answer.reference_ids)[:MAX_REFERENCES]
    if not chosen:
        rejected("model-lesson", "no-allowed-reference")
        return None
    try:
        return _lesson(answer, topic, chosen)
    except ValidationError as error:
        rejected("model-lesson", error)
        return None


async def generate_lesson(llm: LLMClient, topic: TopicDto, allowed: tuple[ReferenceDto, ...]) -> LessonDto:
    return await ask_json(
        llm, lesson_prompt(topic, allowed), lambda text: parse_lesson(text, topic, allowed), LLM_ERRORS
    )

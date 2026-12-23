"""The study guide: the model's answer read leniently (`api.infra.llm.json_answer`), checked by `GuideDto`.
Its references come from the curated file only."""

from datetime import datetime
from typing import Annotated

from pydantic import Field, ValidationError

from api.core.schema import CamelModel
from api.infra.llm import LLMClient, ask_json
from api.infra.llm.json_answer import ModelIds, ModelText, bounded, model_object, rejected, text_list
from api.modules.catalog import ReferenceDto, TopicDto, cite
from api.modules.study.errors import LLM_ERRORS
from api.modules.study.prompts import guide_prompt
from api.modules.study.schemas import GuideDto, KeyConceptDto, LikelyQuestionDto

MAX_REFERENCES = 3


class ModelConcept(CamelModel):
    term: ModelText = ""
    meaning: ModelText = ""


class ModelQuestion(CamelModel):
    question: ModelText = ""
    answer: ModelText = ""


class ModelGuide(CamelModel):
    """The keys the model answers with. Only ids for the references: the citations come from the file."""

    essentials: Annotated[list[str], text_list(3, 6)]
    key_concepts: Annotated[list[ModelConcept], bounded(4, 8)]
    everyday_example: ModelText = ""
    common_mistakes: Annotated[list[str], text_list(3, 5)]
    likely_questions: Annotated[list[ModelQuestion], bounded(3, 3)]
    reference_ids: ModelIds = Field(default_factory=list)


def parse_guide(
    text: str, topic: TopicDto, allowed: tuple[ReferenceDto, ...], generated_at: datetime
) -> GuideDto | None:
    raw = model_object(text, "study-guide")
    if raw is None:
        return None
    try:
        answer = ModelGuide.model_validate(raw)
    except ValidationError as error:
        rejected("study-guide", error)
        return None
    references = cite(allowed, answer.reference_ids)[:MAX_REFERENCES]
    try:
        return GuideDto(
            topic=topic,
            essentials=answer.essentials,
            key_concepts=[KeyConceptDto.model_validate(c.model_dump()) for c in answer.key_concepts],
            everyday_example=answer.everyday_example,
            common_mistakes=answer.common_mistakes,
            likely_questions=[
                LikelyQuestionDto.model_validate(q.model_dump()) for q in answer.likely_questions
            ],
            references=references,
            generated_at=generated_at,
        )
    except ValidationError as error:
        rejected("study-guide", error)
        return None


async def generate_guide(
    llm: LLMClient, topic: TopicDto, allowed: tuple[ReferenceDto, ...], generated_at: datetime
) -> GuideDto:
    return await ask_json(
        llm,
        guide_prompt(topic, allowed),
        lambda text: parse_guide(text, topic, allowed, generated_at),
        LLM_ERRORS,
    )

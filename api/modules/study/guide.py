"""The study guide: the model's answer checked against the guide's counts and the curated references only."""

from datetime import datetime

from pydantic import ValidationError

from api.core.schema import CamelModel
from api.infra.llm import LLMClient
from api.infra.llm.json_answer import find_json
from api.modules.catalog import ReferenceDto, TopicDto, cite
from api.modules.study.calls import ask_json
from api.modules.study.prompts import guide_prompt
from api.modules.study.schemas import GuideDto, KeyConceptDto, LikelyQuestionDto

MAX_REFERENCES = 3


class ModelGuide(CamelModel):
    """The keys the model answers with. Only ids for the references: the citations come from the file."""

    essentials: list[str]
    key_concepts: list[KeyConceptDto]
    everyday_example: str
    common_mistakes: list[str]
    likely_questions: list[LikelyQuestionDto]
    reference_ids: list[str] = []


def parse_guide(
    text: str, topic: TopicDto, allowed: tuple[ReferenceDto, ...], generated_at: datetime
) -> GuideDto | None:
    raw = find_json(text, dict)
    if raw is None:
        return None
    try:
        answer = ModelGuide.model_validate(raw)
        return GuideDto(
            topic=topic,
            essentials=answer.essentials,
            key_concepts=answer.key_concepts,
            everyday_example=answer.everyday_example,
            common_mistakes=answer.common_mistakes,
            likely_questions=answer.likely_questions,
            references=cite(allowed, answer.reference_ids)[:MAX_REFERENCES],
            generated_at=generated_at,
        )
    except ValidationError:
        return None


async def generate_guide(
    llm: LLMClient, topic: TopicDto, allowed: tuple[ReferenceDto, ...], generated_at: datetime
) -> GuideDto:
    return await ask_json(
        llm,
        guide_prompt(topic, allowed),
        lambda text: parse_guide(text, topic, allowed, generated_at),
    )

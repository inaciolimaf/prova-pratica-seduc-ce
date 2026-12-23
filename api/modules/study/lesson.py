"""The model lesson: the model's answer checked by `LessonDto` (counts, the 0-20 script); references by id."""

from pydantic import Field, ValidationError

from api.core.schema import CamelModel
from api.infra.llm import LLMClient
from api.infra.llm.json_answer import find_json
from api.modules.catalog import ReferenceDto, TopicDto, cite
from api.modules.study.calls import ask_json
from api.modules.study.prompts import lesson_prompt
from api.modules.study.schemas import BoardDto, LessonDto, PlanDto, ScriptSegmentDto

MAX_REFERENCES = 3


class ModelPlan(CamelModel):
    objectives: str
    content: str
    methodology: str
    assessment: str


class ModelLesson(CamelModel):
    cut: str
    plan: ModelPlan
    reference_ids: list[str] = Field(default_factory=list)
    script: list[ScriptSegmentDto]
    board: BoardDto
    why_it_works: list[str]


def _citations(references: list[ReferenceDto]) -> str:
    return "\n".join(item.citation for item in references)


def parse_lesson(text: str, topic: TopicDto, allowed: tuple[ReferenceDto, ...]) -> LessonDto | None:
    raw = find_json(text, dict)
    if raw is None:
        return None
    try:
        answer = ModelLesson.model_validate(raw)
        chosen = cite(allowed, answer.reference_ids)[:MAX_REFERENCES]
        if not chosen:
            return None
        plan = answer.plan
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
            script=answer.script,
            board=answer.board,
            why_it_works=answer.why_it_works,
        )
    except ValidationError:
        return None


async def generate_lesson(llm: LLMClient, topic: TopicDto, allowed: tuple[ReferenceDto, ...]) -> LessonDto:
    return await ask_json(llm, lesson_prompt(topic, allowed), lambda text: parse_lesson(text, topic, allowed))

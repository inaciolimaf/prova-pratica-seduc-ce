"""One question of the panel for the answer drill: read leniently, checked by `ModelQuestion` and the DTO, one
retry then 502."""

from pydantic import ValidationError

from api.infra.llm import LLMClient, ask_json
from api.infra.llm.json_answer import model_object, rejected
from api.modules.panel.calls.errors import LLM_ERRORS
from api.modules.panel.drills.answer import ModelQuestion
from api.modules.panel.prompts.drills import drill_question_prompt
from api.modules.panel.schemas import DrillQuestionDto, LessonContext


def parse_drill_question(text: str) -> DrillQuestionDto | None:
    raw = model_object(text, "drill-question")
    if raw is None:
        return None
    try:
        answer = ModelQuestion.model_validate(raw)
        return DrillQuestionDto(who=answer.who, question=answer.question)
    except ValidationError as error:
        rejected("drill-question", error)
        return None


async def drill_question(llm: LLMClient, lesson: LessonContext) -> DrillQuestionDto:
    return await ask_json(llm, drill_question_prompt(lesson), parse_drill_question, LLM_ERRORS)

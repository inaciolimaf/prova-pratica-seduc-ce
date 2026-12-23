"""One question of the panel for the answer drill: checked by `ModelQuestion`, one retry, then 502."""

from pydantic import ValidationError

from api.infra.llm import LLMClient
from api.infra.llm.json_answer import find_json
from api.modules.panel.calls.ask import ask_json
from api.modules.panel.drills.answer import ModelQuestion
from api.modules.panel.prompts.drills import drill_question_prompt
from api.modules.panel.schemas import DrillQuestionDto, LessonContext


def parse_drill_question(text: str) -> DrillQuestionDto | None:
    raw = find_json(text, dict)
    if raw is None:
        return None
    try:
        answer = ModelQuestion.model_validate(raw)
    except ValidationError:
        return None
    return DrillQuestionDto(who=answer.who, question=answer.question)


async def drill_question(llm: LLMClient, lesson: LessonContext) -> DrillQuestionDto:
    return await ask_json(llm, drill_question_prompt(lesson), parse_drill_question)

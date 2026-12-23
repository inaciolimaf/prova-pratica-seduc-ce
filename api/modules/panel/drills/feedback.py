"""The feedback on one drill: the model's answer checked by `ModelFeedback`, one retry, then 502."""

from pydantic import ValidationError

from api.infra.llm import LLMClient
from api.infra.llm.json_answer import find_json
from api.modules.panel.calls.ask import ask_json
from api.modules.panel.drills.answer import ModelFeedback
from api.modules.panel.prompts.drills import drill_feedback_prompt
from api.modules.panel.schemas import DrillFeedbackDto, DrillFeedbackRequest


def parse_feedback(text: str) -> DrillFeedbackDto | None:
    raw = find_json(text, dict)
    if raw is None:
        return None
    try:
        answer = ModelFeedback.model_validate(raw)
    except ValidationError:
        return None
    return DrillFeedbackDto(
        verdict=answer.verdict,
        strengths=answer.strengths,
        fixes=answer.fixes,
        next_try=answer.next_try,
    )


async def drill_feedback(llm: LLMClient, body: DrillFeedbackRequest) -> DrillFeedbackDto:
    return await ask_json(llm, drill_feedback_prompt(body), parse_feedback)

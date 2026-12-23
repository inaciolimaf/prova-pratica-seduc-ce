"""The feedback on one drill: the model's answer read leniently, checked by `ModelFeedback` and the DTO.
One retry, then 502."""

from pydantic import ValidationError

from api.infra.llm import LLMClient, ask_json
from api.infra.llm.json_answer import model_object, rejected
from api.modules.panel.calls.errors import LLM_ERRORS
from api.modules.panel.drills.answer import ModelFeedback
from api.modules.panel.prompts.drills import drill_feedback_prompt
from api.modules.panel.schemas import DrillFeedbackDto, DrillFeedbackRequest, DrillFixDto


def parse_feedback(text: str) -> DrillFeedbackDto | None:
    raw = model_object(text, "drill-feedback")
    if raw is None:
        return None
    try:
        answer = ModelFeedback.model_validate(raw)
        return DrillFeedbackDto(
            verdict=answer.verdict,
            strengths=answer.strengths,
            fixes=[DrillFixDto.model_validate(fix.model_dump()) for fix in answer.fixes],
            next_try=answer.next_try,
        )
    except ValidationError as error:
        rejected("drill-feedback", error)
        return None


async def drill_feedback(llm: LLMClient, body: DrillFeedbackRequest) -> DrillFeedbackDto:
    return await ask_json(llm, drill_feedback_prompt(body), parse_feedback, LLM_ERRORS)

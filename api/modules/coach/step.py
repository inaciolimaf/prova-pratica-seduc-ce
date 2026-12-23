"""One plan step: the model's answer checked by `PlanStepDto`; a reference step comes from the file only."""

from pydantic import Field, ValidationError

from api.core.schema import CamelModel
from api.infra.llm import LLMClient
from api.infra.llm.json_answer import find_json
from api.modules.catalog import ReferenceDto, cite
from api.modules.coach.calls import ask_json
from api.modules.coach.prompts import plan_step_prompt
from api.modules.coach.schemas import PlanStep, PlanStepDto, PlanStepRequest

MAX_REFERENCES = 3
MAX_OPTIONS = 3


class ModelStep(CamelModel):
    suggestion: str = ""
    tips: list[str] = Field(default_factory=list)
    options: list[str] = Field(default_factory=list)
    reference_ids: list[str] = Field(default_factory=list)


def parse_step(text: str, step: PlanStep, allowed: tuple[ReferenceDto, ...]) -> PlanStepDto | None:
    raw = find_json(text, dict)
    if raw is None:
        return None
    try:
        answer = ModelStep.model_validate(raw)
        if step == "references":
            chosen = cite(allowed, answer.reference_ids)[:MAX_REFERENCES]
            if not chosen:
                return None
            return PlanStepDto(suggestion="\n".join(item.citation for item in chosen), tips=answer.tips)
        return PlanStepDto(
            suggestion=answer.suggestion,
            tips=answer.tips,
            options=answer.options[:MAX_OPTIONS],
        )
    except ValidationError:
        return None


async def plan_step(llm: LLMClient, body: PlanStepRequest, allowed: tuple[ReferenceDto, ...]) -> PlanStepDto:
    prompt = plan_step_prompt(body.context, body.step, body.notes, allowed)
    return await ask_json(llm, prompt, lambda text: parse_step(text, body.step, allowed))

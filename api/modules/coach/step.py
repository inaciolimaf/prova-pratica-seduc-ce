"""One plan step: the model's answer read leniently and checked by `PlanStepDto`. A reference step
takes its citations from the file only: the allowed references the model named by id."""

from typing import Annotated

from pydantic import Field, ValidationError

from api.core.schema import CamelModel
from api.infra.llm import LLMClient, ask_json
from api.infra.llm.json_answer import ModelIds, ModelText, model_object, rejected, text_list
from api.modules.catalog import ReferenceDto, cite
from api.modules.coach.errors import LLM_ERRORS
from api.modules.coach.prompts import plan_step_prompt
from api.modules.coach.schemas import PlanStep, PlanStepDto, PlanStepRequest

MAX_REFERENCES = 3
MAX_OPTIONS = 3


class ModelStep(CamelModel):
    suggestion: ModelText = ""
    tips: Annotated[list[str], text_list(2, 3)]
    options: Annotated[list[str], text_list(0, MAX_OPTIONS)] = Field(default_factory=list)
    reference_ids: ModelIds = Field(default_factory=list)


def parse_step(text: str, step: PlanStep, allowed: tuple[ReferenceDto, ...]) -> PlanStepDto | None:
    raw = model_object(text, "coach-step")
    if raw is None:
        return None
    try:
        answer = ModelStep.model_validate(raw)
    except ValidationError as error:
        rejected("coach-step", error)
        return None
    if step == "references":
        chosen = cite(allowed, answer.reference_ids)[:MAX_REFERENCES]
        if not chosen:
            rejected("coach-step", "no-allowed-reference")
            return None
        suggestion, options = "\n".join(item.citation for item in chosen), []
    else:
        suggestion, options = answer.suggestion, answer.options
    try:
        return PlanStepDto(suggestion=suggestion, tips=answer.tips, options=options)
    except ValidationError as error:
        rejected("coach-step", error)
        return None


async def plan_step(llm: LLMClient, body: PlanStepRequest, allowed: tuple[ReferenceDto, ...]) -> PlanStepDto:
    prompt = plan_step_prompt(body.context, body.step, body.notes, allowed)
    return await ask_json(llm, prompt, lambda text: parse_step(text, body.step, allowed), LLM_ERRORS)

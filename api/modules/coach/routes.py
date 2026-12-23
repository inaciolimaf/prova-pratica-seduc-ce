"""HTTP of the coach: `POST /api/coach/plan-step`, one field of the plan at a time."""

from fastapi import APIRouter

from api.modules.catalog import ReferencesDep, SubjectsDep, allowed_references
from api.modules.coach.deps import LlmDep
from api.modules.coach.schemas import PlanStepDto, PlanStepRequest
from api.modules.coach.step import plan_step

router = APIRouter(prefix="/api/coach", tags=["coach"])


@router.post("/plan-step", response_model=PlanStepDto, summary="A suggestion for one plan field")
async def plan_step_route(
    body: PlanStepRequest, llm: LlmDep, subjects: SubjectsDep, book: ReferencesDep
) -> PlanStepDto:
    # Every step checks the subject exists (404 as on the other routes); only the references step cites.
    allowed = allowed_references(subjects, book, body.context.subject)
    return await plan_step(llm, body, allowed if body.step == "references" else ())

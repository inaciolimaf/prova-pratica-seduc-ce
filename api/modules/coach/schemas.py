"""Coach DTOs: one step of the lesson plan at a time, with a suggestion, the reasons and alternatives."""

from typing import Literal

from pydantic import Field

from api.core.schema import CamelModel, NonEmpty, Notes
from api.modules.panel import LessonContext

PlanStep = Literal["cut", "objectives", "content", "methodology", "assessment", "references"]


class PlanStepRequest(CamelModel):
    context: LessonContext
    step: PlanStep
    #: What the candidate already wrote for this field (may be empty, at most 2000 characters).
    notes: Notes = ""


class PlanStepDto(CamelModel):
    suggestion: NonEmpty
    tips: list[NonEmpty] = Field(min_length=2, max_length=3)
    options: list[NonEmpty] = Field(default_factory=list, max_length=3)

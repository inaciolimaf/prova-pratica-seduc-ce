"""The drill answers of the model: a feedback object and a question, checked before they leave the server."""

from typing import Annotated, Literal

from pydantic import BeforeValidator, Field

from api.core.schema import CamelModel
from api.modules.panel.schemas import DrillFixDto

FEEDBACK_LIMIT = 3


def _word(value: object) -> object:
    """The verdict in any case and with spaces around it still counts."""
    return value.strip().lower() if isinstance(value, str) else value


Verdict = Literal["bom", "quase", "refazer"]


class ModelFeedback(CamelModel):
    verdict: Annotated[Verdict, BeforeValidator(_word)]
    strengths: list[str] = Field(min_length=1, max_length=FEEDBACK_LIMIT)
    fixes: list[DrillFixDto] = Field(min_length=1, max_length=FEEDBACK_LIMIT)
    next_try: str = Field(min_length=1)


class ModelQuestion(CamelModel):
    who: str = Field(min_length=1)
    question: str = Field(min_length=1)

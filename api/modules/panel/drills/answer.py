"""The drill answers of the model: a feedback object and a question, read leniently, checked by the DTOs."""

from typing import Annotated, Literal

from pydantic import BeforeValidator

from api.core.schema import CamelModel
from api.infra.llm.json_answer import ModelText, bounded, fold, text_list

FEEDBACK_LIMIT = 3


def _word(value: object) -> object:
    """The verdict in any case, with accents or spaces around it, still counts."""
    return fold(value) if isinstance(value, str) else value


Verdict = Literal["bom", "quase", "refazer"]


class ModelFix(CamelModel):
    problem: ModelText = ""
    how: ModelText = ""


class ModelFeedback(CamelModel):
    verdict: Annotated[Verdict, BeforeValidator(_word)]
    strengths: Annotated[list[str], text_list(1, FEEDBACK_LIMIT)]
    fixes: Annotated[list[ModelFix], bounded(1, FEEDBACK_LIMIT)]
    next_try: ModelText = ""


class ModelQuestion(CamelModel):
    who: ModelText = ""
    question: ModelText = ""

"""The questions answer: a JSON list of `{quem, pergunta}` (the legacy keys), mapped to `who` / `question`."""

from pydantic import BaseModel, ConfigDict, ValidationError

from api.modules.panel.calls.json_answer import ModelText, find_json
from api.modules.panel.schemas import QuestionDto

QUESTION_COUNT = 3
DEFAULT_WHO = "Banca"


class _ModelQuestion(BaseModel):
    model_config = ConfigDict(extra="ignore")

    quem: ModelText = ""
    pergunta: ModelText = ""


def parse_questions(text: str) -> list[QuestionDto] | None:
    raw = find_json(text, list)
    if not raw:
        return None
    try:
        items = [_ModelQuestion.model_validate(item) for item in raw]
    except ValidationError:
        return None
    questions = [
        QuestionDto(who=item.quem.strip() or DEFAULT_WHO, question=item.pergunta.strip())
        for item in items
        if item.pergunta.strip()
    ]
    return questions[:QUESTION_COUNT] or None

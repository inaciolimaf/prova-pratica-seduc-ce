"""Study DTOs: the study guide and the model lesson, as the API sends them (camelCase).

The counts, the non-empty texts and the 0-20 script rule are checked here, so a stored item or a model answer
that breaks them is refused the same way (`guide.py` and `lesson.py` turn a refusal into one retry, then 502).
"""

from datetime import datetime
from typing import Literal

from pydantic import Field, model_validator

from api.core.schema import CamelModel, NonEmpty
from api.infra.llm.json_answer import fold
from api.modules.catalog import ReferenceDto, TopicDto

LESSON_MINUTES = 20
#: The phases a segment of the model lesson can be in.
Phase = Literal["abertura", "introdução", "desenvolvimento", "atividade", "síntese"]
#: Other labels a model writes for a phase, by their folded form (no case, no accents).
PHASE_LABELS: dict[str, Phase] = {
    fold("abertura"): "abertura",
    fold("apresentação"): "abertura",
    fold("introdução"): "introdução",
    fold("contextualização"): "introdução",
    fold("desenvolvimento"): "desenvolvimento",
    fold("explicação"): "desenvolvimento",
    fold("atividade"): "atividade",
    fold("prática"): "atividade",
    fold("exercício"): "atividade",
    fold("síntese"): "síntese",
    fold("conclusão"): "síntese",
    fold("fechamento"): "síntese",
    fold("resumo"): "síntese",
}


def canonical_phase(value: object) -> Phase:
    """The phase the label names, in any case or with accents; an unknown label is refused."""
    if isinstance(value, str) and fold(value) in PHASE_LABELS:
        return PHASE_LABELS[fold(value)]
    raise ValueError("fase desconhecida")


class KeyConceptDto(CamelModel):
    term: NonEmpty
    meaning: NonEmpty


class LikelyQuestionDto(CamelModel):
    question: NonEmpty
    answer: NonEmpty


class GuideDto(CamelModel):
    topic: TopicDto
    essentials: list[NonEmpty] = Field(min_length=3, max_length=6)
    key_concepts: list[KeyConceptDto] = Field(min_length=4, max_length=8)
    everyday_example: NonEmpty
    common_mistakes: list[NonEmpty] = Field(min_length=3, max_length=5)
    likely_questions: list[LikelyQuestionDto] = Field(min_length=3, max_length=3)
    references: list[ReferenceDto] = Field(min_length=1, max_length=3)
    generated_at: datetime


class PlanDto(CamelModel):
    objectives: NonEmpty
    content: NonEmpty
    methodology: NonEmpty
    assessment: NonEmpty
    references: NonEmpty


class ScriptSegmentDto(CamelModel):
    from_min: int = Field(ge=0, le=LESSON_MINUTES)
    to_min: int = Field(ge=0, le=LESSON_MINUTES)
    phase: Phase
    say: NonEmpty
    board: NonEmpty


class BoardDto(CamelModel):
    left: NonEmpty
    center: NonEmpty
    right: NonEmpty


class LessonDto(CamelModel):
    topic: TopicDto
    cut: NonEmpty
    plan: PlanDto
    script: list[ScriptSegmentDto] = Field(min_length=1)
    board: BoardDto
    why_it_works: list[NonEmpty] = Field(min_length=2, max_length=4)

    @model_validator(mode="after")
    def _script_covers_the_lesson(self) -> "LessonDto":
        """The segments start at 0, end at 20 and follow each other with no gap, no overlap, none empty.

        The order of the phases is not checked: a model may put the activity before the development.
        """
        cursor = 0
        for segment in self.script:
            if segment.from_min != cursor or segment.to_min <= segment.from_min:
                raise ValueError("script with a gap, an overlap or an empty segment")
            cursor = segment.to_min
        if cursor != LESSON_MINUTES:
            raise ValueError("script does not reach the 20th minute")
        return self

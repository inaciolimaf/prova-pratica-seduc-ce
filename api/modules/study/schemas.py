"""Study DTOs: the study guide and the model lesson, as the API sends them (camelCase).

The counts and the 0-20 script rule are checked here, so a stored item or a model answer that breaks them is
refused the same way (`parse.py` turns a refusal into one retry, then 502).
"""

from datetime import datetime
from typing import Literal

from pydantic import Field, model_validator

from api.core.schema import CamelModel
from api.modules.catalog import ReferenceDto, TopicDto

LESSON_MINUTES = 20
#: The phases a segment of the model lesson can be in, in the order a lesson goes.
Phase = Literal["abertura", "introdução", "desenvolvimento", "atividade", "síntese"]


class KeyConceptDto(CamelModel):
    term: str
    meaning: str


class LikelyQuestionDto(CamelModel):
    question: str
    answer: str


class GuideDto(CamelModel):
    topic: TopicDto
    essentials: list[str] = Field(min_length=3, max_length=6)
    key_concepts: list[KeyConceptDto] = Field(min_length=4, max_length=8)
    everyday_example: str
    common_mistakes: list[str] = Field(min_length=3, max_length=5)
    likely_questions: list[LikelyQuestionDto] = Field(min_length=3, max_length=3)
    references: list[ReferenceDto] = Field(min_length=1, max_length=3)
    generated_at: datetime


class PlanDto(CamelModel):
    objectives: str
    content: str
    methodology: str
    assessment: str
    references: str


class ScriptSegmentDto(CamelModel):
    from_min: int = Field(ge=0, le=LESSON_MINUTES)
    to_min: int = Field(ge=0, le=LESSON_MINUTES)
    phase: Phase
    say: str
    board: str


class BoardDto(CamelModel):
    left: str
    center: str
    right: str


class LessonDto(CamelModel):
    topic: TopicDto
    cut: str
    plan: PlanDto
    script: list[ScriptSegmentDto] = Field(min_length=1)
    board: BoardDto
    why_it_works: list[str] = Field(min_length=2, max_length=4)

    @model_validator(mode="after")
    def _script_covers_the_lesson(self) -> "LessonDto":
        """The segments start at 0, end at 20, follow each other with no gap, no overlap, none empty."""
        cursor = 0
        for segment in self.script:
            if segment.from_min != cursor or segment.to_min <= segment.from_min:
                raise ValueError("script with a gap, an overlap or an empty segment")
            cursor = segment.to_min
        if cursor != LESSON_MINUTES:
            raise ValueError("script does not reach the 20th minute")
        return self

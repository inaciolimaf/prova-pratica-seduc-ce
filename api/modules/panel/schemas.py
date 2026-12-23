"""Panel DTOs: the lesson the candidate gave (the shared `LessonContext`) and the answers of the panel."""

from typing import Literal

from pydantic import Field, model_validator

from api.core.schema import CamelModel, DrillTranscript, NonEmpty, PanelQuestion, Trimmed


class Plan(CamelModel):
    objectives: Trimmed = ""
    content: Trimmed = ""
    methodology: Trimmed = ""
    assessment: Trimmed = ""
    references: Trimmed = ""


class LessonContext(CamelModel):
    subject: Trimmed = Field(min_length=1)
    theme_label: Trimmed = ""
    theme: Trimmed = Field(min_length=1)
    cut: Trimmed = ""
    plan: Plan = Field(default_factory=Plan)


class QuestionAnswer(CamelModel):
    who: str
    question: str
    answer: str = ""


class Metrics(CamelModel):
    words: int = Field(ge=0)
    wpm: int | None = Field(default=None, ge=0)
    fillers: list[tuple[str, int]] = Field(default_factory=list)


class QuestionsRequest(LessonContext):
    transcript: Trimmed = ""


class EvaluationRequest(LessonContext):
    transcript: Trimmed = ""
    duration_sec: int = Field(default=0, ge=0)
    metrics: Metrics
    questions: list[QuestionAnswer] = Field(default_factory=list)


class QuestionDto(CamelModel):
    who: str
    question: str


class PromptDto(CamelModel):
    prompt: str


DrillName = Literal["intro", "concept", "closing", "answer"]


class DrillFeedbackRequest(CamelModel):
    """One drill: `question` is the panel question answered (required for the `answer` drill)."""

    context: LessonContext
    drill: DrillName
    transcript: DrillTranscript = ""
    duration_sec: int = Field(default=0, ge=0)
    question: PanelQuestion = ""

    @model_validator(mode="after")
    def _answer_needs_the_question(self) -> "DrillFeedbackRequest":
        if self.drill == "answer" and not self.question:
            raise ValueError("the answer drill needs the panel question")
        return self


class DrillFixDto(CamelModel):
    problem: NonEmpty
    how: NonEmpty


class DrillFeedbackDto(CamelModel):
    verdict: Literal["bom", "quase", "refazer"]
    strengths: list[NonEmpty] = Field(min_length=1, max_length=3)
    fixes: list[DrillFixDto] = Field(min_length=1, max_length=3)
    next_try: NonEmpty


class DrillQuestionDto(CamelModel):
    who: NonEmpty
    question: NonEmpty


class GradeDto(CamelModel):
    aspect: str
    grade: float
    comment: str


class StructureDto(CamelModel):
    introduction: str
    development: str
    conclusion: str


class ImprovementDto(CamelModel):
    problem: str
    fix: str


class EvaluationDto(CamelModel):
    off_topic: bool
    elimination_alert: str
    #: Below 12.5 or off the theme: the score the candidate would be eliminated with.
    eliminated: bool
    pedagogical: list[GradeDto]
    specific1: list[GradeDto]
    specific2: list[GradeDto]
    pedagogical_total: float
    specific_total: float
    #: Final score out of 25: pedagogical total plus the mean of the two specific totals.
    score: float
    structure: StructureDto
    time: str
    board: str
    questioning: str
    strengths: list[str]
    improvements: list[ImprovementDto]
    next_rehearsal: str
    summary: str

"""The prompts of the four panel calls. Same text as the legacy page for the same inputs."""

from api.modules.panel.prompts.context import lesson_context
from api.modules.panel.prompts.texts import (
    ARGUMENT_HEADER,
    BAREMA,
    CALIBRATION,
    EVALUATION_FORMAT,
    EVALUATION_FORMAT_HEADER,
    EVALUATION_TRANSCRIPT_HEADER,
    LIMITS,
    PLAN_REVIEW_TASK,
    QUESTIONS_CONTEXT_HEADER,
    QUESTIONS_TASK,
    RULES,
)
from api.modules.panel.schemas import EvaluationRequest, LessonContext, QuestionAnswer, QuestionsRequest

#: The legacy page sent the last 30 000 characters of the lesson to the questions...
QUESTIONS_TRANSCRIPT_CHARS = 30_000
#: ...and the last 60 000 to the grading.
EVALUATION_TRANSCRIPT_CHARS = 60_000
#: The lesson's time limit in seconds (20 minutes).
LESSON_LIMIT_SEC = 20 * 60
NO_ANSWER = "(sem resposta)"
NO_QUESTIONS = "(não feita)"
NOT_TIMED = "não cronometrada"


def plan_review_prompt(lesson: LessonContext) -> str:
    return RULES + "\n\n" + BAREMA + "\n\n" + lesson_context(lesson) + PLAN_REVIEW_TASK


def questions_prompt(body: QuestionsRequest) -> str:
    return (
        RULES
        + "\n\n"
        + lesson_context(body)
        + QUESTIONS_CONTEXT_HEADER
        + body.transcript[-QUESTIONS_TRANSCRIPT_CHARS:]
        + QUESTIONS_TASK
    )


def evaluation_prompt(body: EvaluationRequest) -> str:
    metrics = body.metrics
    return (
        RULES
        + "\n\n"
        + BAREMA
        + CALIBRATION
        + LIMITS
        + lesson_context(body)
        + "\n\nDURAÇÃO DA AULA: "
        + _duration(body.duration_sec)
        + f"\nPALAVRAS: {metrics.words}"
        + (f"; ritmo {metrics.wpm} palavras/min" if metrics.wpm else "")
        + "\nVÍCIOS DE LINGUAGEM CONTADOS: "
        + (", ".join(f"{word}×{count}" for word, count in metrics.fillers) or "nenhum")
        + EVALUATION_TRANSCRIPT_HEADER
        + body.transcript[-EVALUATION_TRANSCRIPT_CHARS:]
        + ARGUMENT_HEADER
        + (_questions_text(body.questions) or NO_QUESTIONS)
        + EVALUATION_FORMAT_HEADER
        + EVALUATION_FORMAT
    )


def _duration(seconds: int) -> str:
    if not seconds:
        return NOT_TIMED
    overrun = "; ESTOUROU e foi interrompida" if seconds >= LESSON_LIMIT_SEC else ""
    return f"{_clock(seconds)} (limite 20:00{overrun})"


def _clock(seconds: int) -> str:
    return f"{seconds // 60:02d}:{seconds % 60:02d}"


def _questions_text(questions: list[QuestionAnswer]) -> str:
    return "\n".join(
        f"{number}. {item.who}: {item.question}\n   Resposta: {item.answer or NO_ANSWER}"
        for number, item in enumerate(questions, start=1)
    )

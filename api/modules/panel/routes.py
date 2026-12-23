"""HTTP of the panel. The logic lives in `prompts/`, `calls/`, `review/`, `questions/` and `evaluation/`."""

from typing import Any

from fastapi import APIRouter
from fastapi.responses import StreamingResponse

from api.modules.panel.calls.errors import MIN_DRILL_WORDS, MIN_TRANSCRIPT_WORDS, transcript_too_short_error
from api.modules.panel.deps import LlmDep
from api.modules.panel.drills.feedback import drill_feedback
from api.modules.panel.drills.question import drill_question
from api.modules.panel.evaluation.build import to_evaluation
from api.modules.panel.evaluation.run import evaluate
from api.modules.panel.prompts.builders import evaluation_prompt, plan_review_prompt
from api.modules.panel.questions.generate import generate_questions
from api.modules.panel.review.stream import start_review
from api.modules.panel.schemas import (
    DrillFeedbackDto,
    DrillFeedbackRequest,
    DrillQuestionDto,
    EvaluationDto,
    EvaluationRequest,
    LessonContext,
    PromptDto,
    QuestionDto,
    QuestionsRequest,
)

router = APIRouter(prefix="/api/panel", tags=["panel"])

PLAIN_TEXT: dict[str, Any] = {"content": {"text/plain": {}}}


@router.post(
    "/plan-review",
    response_class=StreamingResponse,
    responses={200: PLAIN_TEXT},
    summary="The panel reads the lesson plan (streamed text)",
)
async def plan_review(body: LessonContext, llm: LlmDep) -> StreamingResponse:
    chunks = await start_review(llm, plan_review_prompt(body))
    return StreamingResponse(
        chunks, media_type="text/plain; charset=utf-8", headers={"Cache-Control": "no-store"}
    )


@router.post("/questions", response_model=list[QuestionDto], summary="Three questions after the lesson")
async def questions(body: QuestionsRequest, llm: LlmDep) -> list[QuestionDto]:
    _require_words(body.transcript)
    return await generate_questions(llm, body)


@router.post("/evaluation", response_model=EvaluationDto, summary="The panel grades the lesson")
async def evaluation(body: EvaluationRequest, llm: LlmDep) -> EvaluationDto:
    _require_words(body.transcript)
    return to_evaluation(await evaluate(llm, body))


@router.post("/drill-feedback", response_model=DrillFeedbackDto, summary="Feedback on one drill")
async def drill_feedback_route(body: DrillFeedbackRequest, llm: LlmDep) -> DrillFeedbackDto:
    _require_words(body.transcript, MIN_DRILL_WORDS)
    return await drill_feedback(llm, body)


@router.post("/drill-question", response_model=DrillQuestionDto, summary="One question for the answer drill")
async def drill_question_route(body: LessonContext, llm: LlmDep) -> DrillQuestionDto:
    return await drill_question(llm, body)


def _require_words(transcript: str, minimum: int = MIN_TRANSCRIPT_WORDS) -> None:
    if len(transcript.split()) < minimum:
        raise transcript_too_short_error(minimum)


@router.post("/evaluation-prompt", response_model=PromptDto, summary="The grading request as plain text")
async def evaluation_request(body: EvaluationRequest) -> PromptDto:
    return PromptDto(prompt=evaluation_prompt(body))

"""HTTP of the panel. The logic lives in `prompts/`, `calls/`, `review/`, `questions/` and `evaluation/`."""

from typing import Any

from fastapi import APIRouter
from fastapi.responses import StreamingResponse

from api.modules.panel.calls.errors import MIN_TRANSCRIPT_WORDS, transcript_too_short_error
from api.modules.panel.deps import LlmDep
from api.modules.panel.evaluation.build import to_evaluation
from api.modules.panel.evaluation.run import evaluate
from api.modules.panel.prompts.builders import evaluation_prompt, plan_review_prompt
from api.modules.panel.questions.generate import generate_questions
from api.modules.panel.review.stream import start_review
from api.modules.panel.schemas import (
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


def _require_words(transcript: str) -> None:
    if len(transcript.split()) < MIN_TRANSCRIPT_WORDS:
        raise transcript_too_short_error()


@router.post("/evaluation-prompt", response_model=PromptDto, summary="The grading request as plain text")
async def evaluation_request(body: EvaluationRequest) -> PromptDto:
    return PromptDto(prompt=evaluation_prompt(body))

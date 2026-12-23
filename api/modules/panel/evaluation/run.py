"""Grades the lesson: one model call (with the retry of `ask_json`), then the score is computed."""

from api.infra.llm import LLMClient, ask_json
from api.modules.panel.calls.errors import LLM_ERRORS
from api.modules.panel.evaluation.answer import ModelEvaluation, parse_evaluation
from api.modules.panel.prompts.builders import evaluation_prompt
from api.modules.panel.schemas import EvaluationRequest


async def evaluate(llm: LLMClient, body: EvaluationRequest) -> ModelEvaluation:
    return await ask_json(llm, evaluation_prompt(body), parse_evaluation, LLM_ERRORS)

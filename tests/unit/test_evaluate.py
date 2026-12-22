"""The grading call: one model answer, one retry when it is not valid, errors as product text."""

import json

import pytest

from api.core.errors import AppError
from api.infra.llm import LLMUnavailableError
from api.infra.llm.fake import FakeLLM
from api.modules.panel.evaluation.run import evaluate
from api.modules.panel.schemas import EvaluationRequest
from tests.factories import evaluation_body

ANSWER = json.dumps(
    {
        "pedagogica": [{"aspecto": letter, "nota": 1.5, "comentario": "bom"} for letter in "abcde"],
        "especifica1": [{"aspecto": letter, "nota": 3.5, "comentario": "ok"} for letter in "abcde"],
        "resumo": "Aula sólida.",
    }
)


def _body() -> EvaluationRequest:
    return EvaluationRequest.model_validate(evaluation_body())


async def test_evaluate_sends_the_grading_prompt_and_returns_the_parsed_answer() -> None:
    fake = FakeLLM([ANSWER])
    parsed = await evaluate(fake, _body())
    assert parsed.resumo == "Aula sólida."
    assert len(parsed.pedagogica) == 5
    assert "DURAÇÃO DA AULA: 18:20" in fake.prompts[0]


async def test_evaluate_retries_once_and_then_answers_502() -> None:
    fake = FakeLLM(["não é json", "[]"])
    with pytest.raises(AppError) as caught:
        await evaluate(fake, _body())
    assert caught.value.status_code == 502
    assert len(fake.prompts) == 2


async def test_evaluate_recovers_on_the_retry() -> None:
    fake = FakeLLM(["não é json", ANSWER])
    parsed = await evaluate(fake, _body())
    assert parsed.resumo == "Aula sólida."
    assert len(fake.prompts) == 2


async def test_evaluate_maps_a_model_failure_to_503() -> None:
    with pytest.raises(AppError) as caught:
        await evaluate(FakeLLM([LLMUnavailableError("down")]), _body())
    assert caught.value.status_code == 503

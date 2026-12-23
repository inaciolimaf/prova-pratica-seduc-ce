import json
from collections.abc import AsyncGenerator

import pytest

from api.infra.llm import LLMRateLimitedError, LLMUnavailableError
from api.infra.llm.fake import FakeLLM
from tests.factories import evaluation_body, lesson
from tests.integration.support import MakeClient

# Drives the application in-process through its routes: left out of `make test-unit`.
pytestmark = pytest.mark.integration

#: A lesson of at least 120 words, the least the panel reads.
LONG_LESSON = "Boa aula, hoje falo de frações equivalentes com o quadro e exercícios. " * 12

QUESTIONS_JSON = (
    '```json\n[{"quem":"Pedagogo","pergunta":"Como avalia?"},'
    '{"quem":"Professor da área 1","pergunta":"Por que multiplicar?"},'
    '{"quem":"Professor da área 2","pergunta":"Qual a referência?"}]\n```'
)
EVALUATION_JSON = json.dumps(
    {
        "fora_do_tema": False,
        "alerta_eliminacao": "",
        "pedagogica": [{"aspecto": "abcde"[i], "nota": 1.5, "comentario": "bom"} for i in range(5)],
        "especifica1": [{"aspecto": "abcde"[i], "nota": 3, "comentario": "ok"} for i in range(5)],
        "especifica2": [{"aspecto": "abcde"[i], "nota": "3,5", "comentario": "ok"} for i in range(5)],
        "estrutura": {"introducao": "presente", "desenvolvimento": "boa", "conclusao": "fraca"},
        "tempo": "bom",
        "quadro": "claro",
        "arguicao": "firme",
        "pontos_fortes": ["clareza"],
        "melhorias": [{"problema": "sem referência", "como_corrigir": "cite um livro"}],
        "proximo_ensaio": "conclusão",
        "resumo": "Aula sólida.",
    }
)


async def test_plan_review_streams_plain_text_and_sends_the_legacy_prompt(make_client: MakeClient) -> None:
    fake = FakeLLM(["Plano compatível. Três correções."], chunk_size=8)
    async with make_client(fake) as client:
        response = await client.post("/api/panel/plan-review", json=lesson())
    assert response.status_code == 200
    assert response.headers["content-type"].startswith("text/plain")
    assert response.text == "Plano compatível. Três correções."
    prompt = fake.prompts[0]
    assert prompt.startswith("Contexto: Prova Prática (Aula)")
    assert "TEMA SORTEADO (Tema 1 (2018)): Frações equivalentes" in prompt
    assert "TURMA" not in prompt


async def test_plan_review_reports_an_unavailable_model_with_its_real_status(make_client: MakeClient) -> None:
    async with make_client(FakeLLM([LLMUnavailableError("down")])) as client:
        response = await client.post("/api/panel/plan-review", json=lesson())
    assert response.status_code == 503
    assert response.headers["content-type"] == "application/problem+json"
    assert response.json()["detail"].startswith("Não foi possível falar com a banca IA")


async def test_plan_review_rate_limited_is_429(make_client: MakeClient) -> None:
    async with make_client(FakeLLM([LLMRateLimitedError("slow down")])) as client:
        response = await client.post("/api/panel/plan-review", json=lesson())
    assert response.status_code == 429


async def test_plan_review_error_after_the_first_chunk_is_marked_inline(make_client: MakeClient) -> None:
    class Breaking(FakeLLM):
        async def stream(self, prompt: str) -> AsyncGenerator[str, None]:
            yield "começo "
            raise LLMUnavailableError("connection lost")

    async with make_client(Breaking([])) as client:
        response = await client.post("/api/panel/plan-review", json=lesson())
    assert response.status_code == 200
    assert response.text == "começo [[ERRO]]A resposta da banca IA foi interrompida. Clique de novo."


async def test_plan_review_with_an_empty_answer_is_unavailable_not_an_empty_page(
    make_client: MakeClient,
) -> None:
    async with make_client(FakeLLM([""])) as client:
        response = await client.post("/api/panel/plan-review", json=lesson())
    assert response.status_code == 503
    assert response.json()["detail"].startswith("Não foi possível falar com a banca IA")


async def test_without_a_key_the_model_endpoints_answer_503_in_portuguese(make_client: MakeClient) -> None:
    async with make_client(None) as client:
        plan = await client.post("/api/panel/plan-review", json=lesson())
        questions = await client.post("/api/panel/questions", json={**lesson(), "transcript": "x"})
        evaluation = await client.post("/api/panel/evaluation", json=evaluation_body())
    for response in (plan, questions, evaluation):
        assert response.status_code == 503
        assert "OPENROUTER_API_KEY" in response.json()["detail"]


async def test_questions_come_back_as_three_camel_case_items(make_client: MakeClient) -> None:
    async with make_client(FakeLLM([QUESTIONS_JSON])) as client:
        response = await client.post(
            "/api/panel/questions", json={**lesson(), "transcript": f"  {LONG_LESSON}  "}
        )
    assert response.status_code == 200
    assert response.json() == [
        {"who": "Pedagogo", "question": "Como avalia?"},
        {"who": "Professor da área 1", "question": "Por que multiplicar?"},
        {"who": "Professor da área 2", "question": "Qual a referência?"},
    ]


async def test_questions_retry_once_on_invalid_json_then_succeed(make_client: MakeClient) -> None:
    fake = FakeLLM(["isto não é json", QUESTIONS_JSON])
    async with make_client(fake) as client:
        response = await client.post("/api/panel/questions", json={**lesson(), "transcript": LONG_LESSON})
    assert response.status_code == 200
    assert len(fake.prompts) == 2


async def test_questions_invalid_twice_is_502(make_client: MakeClient) -> None:
    async with make_client(FakeLLM(["nada", "[]"])) as client:
        response = await client.post("/api/panel/questions", json={**lesson(), "transcript": LONG_LESSON})
    assert response.status_code == 502
    assert response.json()["detail"] == "A resposta veio num formato inesperado. Clique de novo."


async def test_a_short_lesson_is_refused_before_any_model_call(make_client: MakeClient) -> None:
    fake = FakeLLM([])
    async with make_client(fake) as client:
        questions = await client.post("/api/panel/questions", json={**lesson(), "transcript": "Muito curta."})
        evaluation = await client.post(
            "/api/panel/evaluation", json=evaluation_body(transcript="Muito curta.")
        )
    for response in (questions, evaluation):
        assert response.status_code == 422
        assert response.json()["detail"] == "A transcrição precisa ter pelo menos 120 palavras."
    assert fake.prompts == []


async def test_questions_model_error_is_mapped(make_client: MakeClient) -> None:
    async with make_client(FakeLLM([LLMUnavailableError("x")])) as client:
        response = await client.post("/api/panel/questions", json={**lesson(), "transcript": LONG_LESSON})
    assert response.status_code == 503


async def test_evaluation_computes_the_score_on_the_server(make_client: MakeClient) -> None:
    async with make_client(FakeLLM([EVALUATION_JSON])) as client:
        response = await client.post("/api/panel/evaluation", json=evaluation_body())
    assert response.status_code == 200
    body = response.json()
    assert body["pedagogicalTotal"] == 7.5
    # examiner 1 gives 15, examiner 2 gives "3,5" each (17.5): the mean is 16.25
    assert body["specificTotal"] == 16.25
    assert body["score"] == 23.75
    assert body["eliminated"] is False
    assert body["structure"] == {"introduction": "presente", "development": "boa", "conclusion": "fraca"}
    assert body["improvements"] == [{"problem": "sem referência", "fix": "cite um livro"}]
    assert body["nextRehearsal"] == "conclusão"
    assert body["specific2"][0]["grade"] == 3.5


async def test_evaluation_prompt_endpoint_needs_no_model(make_client: MakeClient) -> None:
    async with make_client(None) as client:
        response = await client.post("/api/panel/evaluation-prompt", json=evaluation_body())
    assert response.status_code == 200
    prompt = response.json()["prompt"]
    assert "DURAÇÃO DA AULA: 18:20 (limite 20:00)" in prompt
    assert "VÍCIOS DE LINGUAGEM CONTADOS: né×3, tipo×2" in prompt
    assert "ritmo 130 palavras/min" in prompt


async def test_blank_theme_is_refused_with_422_problem_json(make_client: MakeClient) -> None:
    async with make_client(FakeLLM([])) as client:
        response = await client.post("/api/panel/plan-review", json=lesson(theme="   "))
    assert response.status_code == 422
    problem = response.json()
    assert problem["type"] == "validation"
    assert problem["errors"]


async def test_evaluation_without_metrics_is_refused(make_client: MakeClient) -> None:
    body = evaluation_body()
    del body["metrics"]
    async with make_client(FakeLLM([])) as client:
        response = await client.post("/api/panel/evaluation", json=body)
    assert response.status_code == 422

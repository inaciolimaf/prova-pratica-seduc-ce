import json
from collections.abc import Callable
from typing import Any

import httpx
import pytest

from api.core.config import Settings
from api.infra.llm import LLMError, LLMRateLimitedError, LLMUnavailableError, build_llm
from api.infra.llm.fake import FakeLLM
from api.infra.llm.openrouter import OpenRouterClient, _content, _event_data, _text_of

KEY = "sk-or-v1-" + "0123456789" * 4

Handler = Callable[[httpx.Request], httpx.Response]


@pytest.fixture
def upstream(monkeypatch: pytest.MonkeyPatch) -> Callable[[Handler], None]:
    """Routes the OpenRouter client to `handler` instead of the network."""
    real = httpx.AsyncClient

    def install(handler: Handler) -> None:
        def factory(**kwargs: Any) -> httpx.AsyncClient:
            return real(transport=httpx.MockTransport(handler), **kwargs)

        monkeypatch.setattr(httpx, "AsyncClient", factory)

    return install


def _sse(*events: str) -> bytes:
    return "".join(f"data: {event}\n\n: keep-alive\n\n" for event in events).encode()


def _client(provider: str | None = "deepinfra") -> OpenRouterClient:
    return OpenRouterClient(api_key=KEY, model="deepseek/deepseek-v4-flash", provider=provider)


async def test_stream_yields_the_text_chunks_and_sends_the_provider(
    upstream: Callable[[Handler], None],
) -> None:
    seen: list[dict[str, object]] = []

    def handler(request: httpx.Request) -> httpx.Response:
        seen.append(json.loads(request.content))
        assert request.headers["Authorization"] == f"Bearer {KEY}"
        assert request.headers["X-Title"] == "Ensaio Prova Pratica"
        body = _sse(
            '{"choices":[{"delta":{"content":"Olá"}}]}',
            '{"choices":[{"delta":{"content":null}}]}',
            "not json",
            '{"choices":[{"delta":{"content":" mundo"}}]}',
            "[DONE]",
            '{"choices":[{"delta":{"content":"depois do fim"}}]}',
        )
        return httpx.Response(200, content=body)

    upstream(handler)
    chunks = [chunk async for chunk in _client().stream("oi")]
    assert chunks == ["Olá", " mundo"]
    assert seen[0]["stream"] is True
    assert seen[0]["provider"] == {"order": ["deepinfra"], "allow_fallbacks": True}


async def test_stream_without_provider_omits_the_provider_block(upstream: Callable[[Handler], None]) -> None:
    seen: list[dict[str, object]] = []

    def handler(request: httpx.Request) -> httpx.Response:
        seen.append(json.loads(request.content))
        return httpx.Response(200, content=_sse("[DONE]"))

    upstream(handler)
    assert [chunk async for chunk in _client(provider=None).stream("oi")] == []
    assert "provider" not in seen[0]


async def test_stream_error_event_raises_with_the_upstream_message(
    upstream: Callable[[Handler], None],
) -> None:
    upstream(lambda _: httpx.Response(200, content=_sse('{"error":{"message":"modelo indisponível"}}')))
    with pytest.raises(LLMError, match="modelo indisponível"):
        _ = [chunk async for chunk in _client().stream("oi")]


async def test_stream_rate_limit_and_server_errors(upstream: Callable[[Handler], None]) -> None:
    upstream(lambda _: httpx.Response(429))
    with pytest.raises(LLMRateLimitedError):
        _ = [chunk async for chunk in _client().stream("oi")]
    upstream(lambda _: httpx.Response(503, content=b"{}"))
    with pytest.raises(LLMUnavailableError, match="503"):
        _ = [chunk async for chunk in _client().stream("oi")]


async def test_stream_network_failure_is_unavailable(upstream: Callable[[Handler], None]) -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        raise httpx.ReadTimeout("slow", request=request)

    upstream(handler)
    with pytest.raises(LLMUnavailableError, match="ReadTimeout"):
        _ = [chunk async for chunk in _client().stream("oi")]


async def test_complete_returns_the_message_content(upstream: Callable[[Handler], None]) -> None:
    upstream(lambda _: httpx.Response(200, json={"choices": [{"message": {"content": "resposta"}}]}))
    assert await _client().complete("oi") == "resposta"


async def test_complete_errors(upstream: Callable[[Handler], None]) -> None:
    upstream(lambda _: httpx.Response(429))
    with pytest.raises(LLMRateLimitedError):
        await _client().complete("oi")
    upstream(lambda _: httpx.Response(200, json={"choices": [{"message": {"content": None}}]}))
    assert await _client().complete("oi") == ""
    upstream(lambda _: httpx.Response(200, json={"sem": "escolhas"}))
    with pytest.raises(LLMUnavailableError, match="without content"):
        await _client().complete("oi")

    def timeout(request: httpx.Request) -> httpx.Response:
        raise httpx.ConnectTimeout("no", request=request)

    upstream(timeout)
    with pytest.raises(LLMUnavailableError, match="ConnectTimeout"):
        await _client().complete("oi")


def test_content_reads_non_text_as_empty() -> None:
    assert _content(httpx.Response(200, json={"choices": [{"message": {"content": 3}}]})) == ""


@pytest.mark.parametrize(
    "data",
    [
        '{"choices": {"a": 1}}',
        '{"choices": "texto"}',
        '{"choices": [1]}',
        '{"choices": [{"delta": "texto"}]}',
    ],
)
def test_malformed_choices_are_an_llm_error(data: str) -> None:
    with pytest.raises(LLMError, match="malformed choices"):
        _text_of(data)


def test_a_chunk_without_choices_is_skipped() -> None:
    assert _text_of('{"id": "keep-alive"}') is None
    assert _text_of('{"choices": [], "id": "x"}') is None


async def test_a_malformed_chunk_from_the_stream_is_an_llm_error(upstream: Callable[[Handler], None]) -> None:
    upstream(lambda _: httpx.Response(200, content=_sse('{"choices": [1]}')))
    with pytest.raises(LLMError, match="malformed choices"):
        _ = [chunk async for chunk in _client().stream("oi")]


def test_event_helpers() -> None:
    assert _event_data(": comment") is None
    assert _event_data("data:   [DONE]  ") == "[DONE]"
    assert _text_of("[1, 2]") is None
    assert _text_of("{bad") is None
    assert _text_of('{"choices": [{"delta": {}}]}') is None
    assert _text_of('{"choices": []}') is None
    assert _text_of('{"choices": [{"delta": {"content": "x"}}]}') == "x"


def test_build_llm_needs_a_key() -> None:
    assert build_llm(Settings()) is None
    assert build_llm(Settings(openrouter_api_key=None, llm_provider="")) is None
    client = build_llm(Settings(openrouter_api_key=KEY, llm_provider=""))
    assert isinstance(client, OpenRouterClient)


async def test_fake_llm_answers_in_order_and_fails_when_out_of_answers() -> None:
    fake = FakeLLM(["primeira", LLMRateLimitedError("muitos")], chunk_size=3)
    assert [c async for c in fake.stream("p1")] == ["pri", "mei", "ra"]
    with pytest.raises(LLMRateLimitedError):
        await fake.complete("p2")
    with pytest.raises(LLMError, match="no scripted answer"):
        await fake.complete("p3")
    assert fake.prompts == ["p1", "p2", "p3"]


async def test_fake_llm_answers_from_a_function() -> None:
    fake = FakeLLM(lambda prompt: prompt.upper())
    assert await fake.complete("abc") == "ABC"

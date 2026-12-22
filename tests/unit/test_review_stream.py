"""The plan review's stream: what it yields, when it fails, and that a client leaving closes the upstream."""

import inspect
from collections.abc import AsyncGenerator

import pytest

from api.core.errors import AppError
from api.infra.llm import LLMError, LLMUnavailableError
from api.modules.panel.review.stream import ERROR_MARK, INTERRUPTED_TEXT, start_review


class _Upstream:
    """A model whose stream is a generator the test can inspect after the response is gone."""

    def __init__(self, chunks: list[str], fail_after: LLMError | None = None) -> None:
        self.generator = self._run(chunks, fail_after)

    async def _run(self, chunks: list[str], fail_after: LLMError | None) -> AsyncGenerator[str, None]:
        for chunk in chunks:
            yield chunk
        if fail_after is not None:
            raise fail_after

    def stream(self, prompt: str) -> AsyncGenerator[str, None]:
        return self.generator

    async def complete(self, prompt: str) -> str:
        raise AssertionError("the review streams")


async def test_a_client_leaving_closes_the_upstream_stream() -> None:
    upstream = _Upstream(["um ", "dois ", "três"])
    body = await start_review(upstream, "prompt")
    assert await anext(body) == "um "
    await body.aclose()  # the client disconnected after the first chunk
    assert (
        inspect.getasyncgenstate(upstream.generator) == inspect.AGEN_CLOSED
    )  # the model connection is released


async def test_an_empty_answer_before_any_text_is_unavailable() -> None:
    with pytest.raises(AppError) as caught:
        await start_review(_Upstream([]), "prompt")
    assert caught.value.status_code == 503


async def test_a_failure_after_the_first_chunk_is_marked_with_a_portuguese_sentence() -> None:
    upstream = _Upstream(["começo "], fail_after=LLMUnavailableError("stream failed: ReadTimeout"))
    body = await start_review(upstream, "prompt")
    text = "".join([chunk async for chunk in body])
    assert text == f"começo {ERROR_MARK}{INTERRUPTED_TEXT}"
    assert "ReadTimeout" not in text
    assert INTERRUPTED_TEXT.endswith(".")

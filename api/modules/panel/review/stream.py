"""The plan review streams as the model writes it. The first chunk is read before the response starts,
so a model that is down or rate limited still answers with its real status (503 / 429), not a 200 with an
error inside the text. A failure after the first chunk is written as the legacy page did: `[[ERRO]]...`."""

from collections.abc import AsyncIterator

from api.core.log import log
from api.infra.llm import LLMClient, LLMError
from api.modules.panel.calls.errors import from_llm_error

_log = log(__name__)
ERROR_MARK = "[[ERRO]]"


async def start_review(llm: LLMClient, prompt: str) -> AsyncIterator[str]:
    chunks = llm.stream(prompt)
    try:
        first: str | None = await anext(chunks)
    except StopAsyncIteration:
        first = None
    except LLMError as error:
        raise from_llm_error(error) from error
    return _body(first, chunks)


async def _body(first: str | None, chunks: AsyncIterator[str]) -> AsyncIterator[str]:
    if first is not None:
        yield first
    try:
        async for chunk in chunks:
            yield chunk
    except LLMError as error:
        _log.warning("panel.review_interrupted", error=error.message)
        yield f"{ERROR_MARK}{error.message}"

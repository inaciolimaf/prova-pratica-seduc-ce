"""The plan review streams as the model writes it. The first chunk is read before the response starts,
so a model that is down, rate limited or silent still answers with its real status (503 / 429), not a 200
with an error inside the text. A failure after the first chunk is marked `[[ERRO]]` and a Portuguese
sentence, as the page expects; the technical reason goes to the log only."""

from collections.abc import AsyncGenerator

from api.core.log import log
from api.infra.llm import LLMClient, LLMError
from api.modules.panel.calls.errors import LLM_ERRORS, unavailable_error

_log = log(__name__)
ERROR_MARK = "[[ERRO]]"
#: What the user reads when the answer breaks off. The reason is in the log.
INTERRUPTED_TEXT = "A resposta da banca IA foi interrompida. Clique de novo."


async def start_review(llm: LLMClient, prompt: str) -> AsyncGenerator[str, None]:
    chunks = llm.stream(prompt)
    try:
        first = await anext(chunks)
    except StopAsyncIteration as error:
        _log.warning("panel.review_empty")
        raise unavailable_error() from error
    except LLMError as error:
        raise LLM_ERRORS.from_llm(error) from error
    return _body(first, chunks)


async def _body(first: str, chunks: AsyncGenerator[str, None]) -> AsyncGenerator[str, None]:
    try:
        yield first
        async for chunk in chunks:
            yield chunk
    except LLMError as error:
        _log.warning("panel.review_interrupted", error=error.message)
        yield f"{ERROR_MARK}{INTERRUPTED_TEXT}"
    finally:
        # The client may have left: the connection to the model must not outlive the response.
        await chunks.aclose()

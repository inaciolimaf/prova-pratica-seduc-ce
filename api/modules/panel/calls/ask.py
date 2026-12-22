"""How the panel asks the model: one call, failures as product text, one retry when the JSON is not valid."""

from collections.abc import Callable

from api.infra.llm import LLMClient, LLMError
from api.modules.panel.calls.errors import from_llm_error, invalid_answer_error

#: The first answer and one retry, as the spec asks: a second bad answer is a 502.
ATTEMPTS = 2


async def complete_text(llm: LLMClient, prompt: str) -> str:
    try:
        return await llm.complete(prompt)
    except LLMError as error:
        raise from_llm_error(error) from error


async def ask_json[T](llm: LLMClient, prompt: str, parse: Callable[[str], T | None]) -> T:
    for _ in range(ATTEMPTS):
        parsed = parse(await complete_text(llm, prompt))
        if parsed is not None:
            return parsed
    raise invalid_answer_error()

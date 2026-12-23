"""How the study module asks the model: one call, failures as product text, one retry on an invalid answer."""

from collections.abc import Callable

from api.infra.llm import LLMClient, LLMError
from api.modules.study.errors import from_llm_error, invalid_answer_error

#: The first answer and one retry; a second invalid answer is a 502.
ATTEMPTS = 2


async def ask_json[T](llm: LLMClient, prompt: str, parse: Callable[[str], T | None]) -> T:
    for _ in range(ATTEMPTS):
        try:
            text = await llm.complete(prompt)
        except LLMError as error:
            raise from_llm_error(error) from error
        parsed = parse(text)
        if parsed is not None:
            return parsed
    raise invalid_answer_error()

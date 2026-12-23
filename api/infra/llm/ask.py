"""How a module asks the model for a JSON answer: one call, failures as product text, one retry on a refused
answer, then 502. Each module passes its own product text (`ProductErrors`); the mechanics are here, once."""

from collections.abc import Callable
from dataclasses import dataclass

from api.core.errors import AppError
from api.infra.llm.errors import LLMError, LLMRateLimitedError
from api.infra.llm.protocol import LLMClient

#: The first answer and one retry; a second refused answer is a 502.
ATTEMPTS = 2


@dataclass(frozen=True)
class ProductErrors:
    """The product text (pt-BR, with a stable `kind`) of the failures of one module's model calls."""

    unavailable: Callable[[], AppError]
    rate_limited: Callable[[], AppError]
    invalid_answer: Callable[[], AppError]

    def from_llm(self, error: LLMError) -> AppError:
        if isinstance(error, LLMRateLimitedError):
            return self.rate_limited()
        return self.unavailable()


async def complete_text(llm: LLMClient, prompt: str, errors: ProductErrors) -> str:
    try:
        return await llm.complete(prompt)
    except LLMError as error:
        raise errors.from_llm(error) from error


async def ask_json[T](
    llm: LLMClient, prompt: str, parse: Callable[[str], T | None], errors: ProductErrors
) -> T:
    """`parse` returns the checked answer, or `None` (already logged by `rejected`) for a refused one."""
    for _ in range(ATTEMPTS):
        parsed = parse(await complete_text(llm, prompt, errors))
        if parsed is not None:
            return parsed
    raise errors.invalid_answer()

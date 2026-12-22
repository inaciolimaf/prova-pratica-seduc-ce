"""A scripted model for tests: the suite never reaches the network. Records every prompt it gets."""

from collections.abc import AsyncGenerator, Callable

from api.infra.llm.errors import LLMError


class FakeLLM:
    """`answers` is either a list consumed in order (an element that is an `LLMError` is raised), or a
    function of the prompt. Running out of scripted answers raises, so a test fails loudly."""

    def __init__(
        self,
        answers: list[str | LLMError] | Callable[[str], str],
        *,
        chunk_size: int = 12,
    ) -> None:
        self._answers = answers
        self._chunk_size = chunk_size
        self.prompts: list[str] = []

    def _next(self, prompt: str) -> str:
        self.prompts.append(prompt)
        if callable(self._answers):
            return self._answers(prompt)
        if not self._answers:
            raise LLMError("FakeLLM has no scripted answer left")
        answer = self._answers.pop(0)
        if isinstance(answer, LLMError):
            raise answer
        return answer

    async def stream(self, prompt: str) -> AsyncGenerator[str, None]:
        text = self._next(prompt)
        for start in range(0, len(text), self._chunk_size):
            yield text[start : start + self._chunk_size]

    async def complete(self, prompt: str) -> str:
        return self._next(prompt)

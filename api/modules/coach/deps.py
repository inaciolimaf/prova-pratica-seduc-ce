"""FastAPI dependencies of the coach: the model client, or 503 when the process has no key."""

from typing import Annotated

from fastapi import Depends, Request

from api.infra.llm import LLMClient
from api.modules.coach.errors import not_configured_error


def get_llm(request: Request) -> LLMClient:
    llm: LLMClient | None = request.app.state.llm
    if llm is None:
        raise not_configured_error()
    return llm


LlmDep = Annotated[LLMClient, Depends(get_llm)]

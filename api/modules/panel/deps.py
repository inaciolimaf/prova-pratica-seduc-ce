"""FastAPI dependencies of the panel: the model client, or 503 when the process has no key."""

from typing import Annotated

from fastapi import Depends, Request

from api.infra.llm import LLMClient
from api.modules.panel.calls.errors import no_key_error


def get_llm(request: Request) -> LLMClient:
    llm: LLMClient | None = request.app.state.llm
    if llm is None:
        raise no_key_error()
    return llm


LlmDep = Annotated[LLMClient, Depends(get_llm)]

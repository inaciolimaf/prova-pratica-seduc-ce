"""FastAPI dependencies of the study module: the model client (optional: a cached item needs none), cache."""

from typing import Annotated

from fastapi import Depends, Request

from api.infra.cache import ContentCache
from api.infra.llm import LLMClient
from api.modules.study.errors import not_configured_error


def get_llm_or_none(request: Request) -> LLMClient | None:
    llm: LLMClient | None = request.app.state.llm
    return llm


def require_llm(llm: LLMClient | None) -> LLMClient:
    if llm is None:
        raise not_configured_error()
    return llm


def get_cache(request: Request) -> ContentCache:
    cache: ContentCache = request.app.state.cache
    return cache


OptionalLlmDep = Annotated[LLMClient | None, Depends(get_llm_or_none)]
CacheDep = Annotated[ContentCache, Depends(get_cache)]

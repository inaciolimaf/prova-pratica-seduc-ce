"""Reads and generates the cached items: the cache holds each item's JSON. A stored item that no longer
checks (a hand-edited file, or a shape changed by a deploy) is treated as missing: the GET says not generated,
the POST makes it again. Its key holds a digest of the topic text and of the references it may cite."""

import asyncio
import hashlib
from collections.abc import Awaitable, Callable

from pydantic import ValidationError

from api.core.log import log
from api.core.schema import CamelModel, validation_problems
from api.infra.cache import ContentCache, content_key
from api.modules.catalog import ReferenceDto, TopicDto
from api.modules.study.errors import not_generated_error

_log = log(__name__)


def content_digest(topic: TopicDto, allowed: tuple[ReferenceDto, ...]) -> str:
    """A short digest of the topic's text and of the references it may cite (id and citation)."""
    material = "\n".join([topic.text, *sorted(f"{item.id}|{item.citation}" for item in allowed)])
    return hashlib.sha1(material.encode("utf-8"), usedforsecurity=False).hexdigest()[:16]


def item_key(feature: str, topic: TopicDto, allowed: tuple[ReferenceDto, ...], version: str) -> str:
    """The key of one item: the topic, the digest of its text and references, and the prompt version."""
    digest = content_digest(topic, allowed)
    return content_key(feature, topic.subject, topic.kind, str(topic.index), digest, version)


def _refused(model: type[CamelModel], text: str) -> list[str] | None:
    try:
        model.model_validate_json(text)
    except ValidationError as error:
        return validation_problems(error)
    return None


async def read_cached[T: CamelModel](cache: ContentCache, key: str, model: type[T]) -> T:
    text = await asyncio.to_thread(cache.read, key)
    if text is None:
        raise not_generated_error()
    problems = _refused(model, text)
    if problems is not None:
        _log.warning("study.cache_item_invalid", key=key, problems=problems)
        raise not_generated_error()
    return model.model_validate_json(text)


async def generate_cached[T: CamelModel](
    cache: ContentCache, key: str, model: type[T], make: Callable[[], Awaitable[T]]
) -> T:
    """One generation per key: the first request makes the item, the others (and later ones) read it."""

    async def produce() -> str:
        return (await make()).model_dump_json(by_alias=True)

    def accept(stored: str) -> bool:
        problems = _refused(model, stored)
        if problems is not None:
            _log.warning("study.cache_item_invalid", key=key, problems=problems)
        return problems is None

    return model.model_validate_json(await cache.get_or_create(key, produce, accept))

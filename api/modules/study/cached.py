"""Reads and generates the cached items. The cache holds the item's JSON; it is validated again when read."""

from collections.abc import Awaitable, Callable

from api.core.schema import CamelModel
from api.infra.cache import ContentCache
from api.modules.study.errors import not_generated_error


async def read_cached[T: CamelModel](cache: ContentCache, key: str, model: type[T]) -> T:
    text = cache.read(key)
    if text is None:
        raise not_generated_error()
    return model.model_validate_json(text)


async def generate_cached[T: CamelModel](
    cache: ContentCache, key: str, model: type[T], make: Callable[[], Awaitable[T]]
) -> T:
    """One generation per key: the first request makes the item, the others (and later ones) read it."""

    async def produce() -> str:
        return (await make()).model_dump_json(by_alias=True)

    return model.model_validate_json(await cache.get_or_create(key, produce))

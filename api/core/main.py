"""FastAPI application factory: `/health`, the catalog and the examining panel under `/api`. Nothing else.

The served instance is `api.core.asgi:app`. Nothing is built at import time, so importing this module reads no
settings and no `.env`; tests call `create_app` directly.
"""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import APIRouter, FastAPI

from api.core import health
from api.core.config import settings
from api.core.errors import register_handlers
from api.core.log import configure_log, log
from api.infra.cache import ContentCache
from api.infra.llm import LLMClient, build_llm
from api.modules.catalog import check_reference_subjects, load_catalog, load_references
from api.modules.catalog import routes as catalog_routes
from api.modules.coach import router as coach_router
from api.modules.panel import router as panel_router
from api.modules.study import router as study_router

_log = log(__name__)

#: Every module router, in one place. A module adds its routes to its own router file, not here.
ROUTERS: tuple[APIRouter, ...] = (catalog_routes.router, panel_router, study_router, coach_router)


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    configure_log(environment=settings().environment)
    _log.info("api.starting", environment=settings().environment, llm=app.state.llm is not None)
    yield
    _log.info("api.stopped")


def create_app(llm: LLMClient | None = None) -> FastAPI:
    """The application. Tests pass a `FakeLLM`; without one, OpenRouter is used when a key is set."""
    cfg = settings()
    app = FastAPI(
        title="Ensaio da Prova Prática",
        version="0.1.0",
        docs_url="/api/docs",
        openapi_url="/api/openapi.json",
        redoc_url=None,
        lifespan=lifespan,
    )
    app.state.subjects = load_catalog(cfg.data_path)
    app.state.references = load_references(cfg.references_path)
    check_reference_subjects(app.state.references, (subject.name for subject in app.state.subjects))
    app.state.cache = ContentCache(cfg.content_cache_path)
    app.state.llm = llm if llm is not None else build_llm(cfg)
    register_handlers(app)
    app.include_router(health.router)
    for router in ROUTERS:
        app.include_router(router)
    return app

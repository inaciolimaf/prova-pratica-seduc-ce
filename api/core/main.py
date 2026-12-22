"""FastAPI application: `/health`, the catalog and the examining panel under `/api`. Nothing else."""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import APIRouter, FastAPI

from api.core import health
from api.core.config import settings
from api.core.errors import register_handlers
from api.core.log import configure_log, log
from api.infra.llm import LLMClient, build_llm
from api.modules.catalog import load_catalog
from api.modules.catalog import routes as catalog_routes
from api.modules.panel import routes as panel_routes

_log = log(__name__)

#: Every module router, in one place. A module adds its routes to its own router file, not here.
ROUTERS: tuple[APIRouter, ...] = (catalog_routes.router, panel_routes.router)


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
    app.state.llm = llm if llm is not None else build_llm(cfg)
    register_handlers(app)
    app.include_router(health.router)
    for router in ROUTERS:
        app.include_router(router)
    return app


app = create_app()

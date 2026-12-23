"""FastAPI application factory: `/health`, the sign-in and the API under `/api`.

Every route of `/api` needs a signed-in user except the sign-in (`POST /api/auth/login`). The protection is
applied here, router by router (`PROTECTED_ROUTERS`), so a new router that is not listed here is public: the
test `tests/integration/test_protection.py` fails for any route that answers without a session.

The served instance is `api.core.asgi:app`. Nothing is built at import time, so importing this module reads no
settings and no `.env`; tests call `create_app` directly.
"""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import APIRouter, Depends, FastAPI

from api.core import health
from api.core.config import settings
from api.core.db import close
from api.core.errors import register_handlers
from api.core.log import configure_log, log
from api.infra.cache import ContentCache
from api.infra.llm import LLMClient, build_llm
from api.modules import auth
from api.modules.catalog import check_reference_subjects, load_catalog, load_references
from api.modules.catalog import routes as catalog_routes
from api.modules.coach import router as coach_router
from api.modules.panel import router as panel_router
from api.modules.study import router as study_router

_log = log(__name__)

#: Routers that answer without a session: the health check and the sign-in (the sign-in is a public router
#: of auth).
PUBLIC_ROUTERS: tuple[APIRouter, ...] = (health.router, auth.public_router)
#: Routers that need a signed-in user, each one behind `require_session`. A module adds its routes to its own
#: router file, and its router here.
PROTECTED_ROUTERS: tuple[APIRouter, ...] = (catalog_routes.router, panel_router, study_router, coach_router)


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    configure_log(environment=settings().environment)
    _log.info("api.starting", environment=settings().environment, llm=app.state.llm is not None)
    yield
    await close()
    _log.info("api.stopped")


def create_app(llm: LLMClient | None = None) -> FastAPI:
    """The application. Tests pass a `FakeLLM`; without one, OpenRouter is used when a key is set."""
    cfg = settings()
    # The interactive docs are a development tool: production serves no /api/docs and no /api/openapi.json.
    dev_docs = cfg.environment != "production"
    app = FastAPI(
        title="Ensaio da Prova Prática",
        version="0.1.0",
        docs_url="/api/docs" if dev_docs else None,
        openapi_url="/api/openapi.json" if dev_docs else None,
        redoc_url=None,
        lifespan=lifespan,
    )
    app.state.subjects = load_catalog(cfg.data_path)
    app.state.references = load_references(cfg.references_path)
    check_reference_subjects(app.state.references, (subject.name for subject in app.state.subjects))
    app.state.cache = ContentCache(cfg.content_cache_path)
    app.state.llm = llm if llm is not None else build_llm(cfg)
    register_handlers(app)
    for router in PUBLIC_ROUTERS:
        app.include_router(router)
    for router in PROTECTED_ROUTERS:
        app.include_router(router, dependencies=[Depends(auth.require_session)])
    app.include_router(auth.account_router)
    app.include_router(auth.admin_router)
    return app

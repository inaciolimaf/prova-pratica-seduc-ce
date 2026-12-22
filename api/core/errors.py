"""Errors as `application/problem+json` (RFC 9457). Every domain error carries a `detail` in pt-BR."""

from typing import Any

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

MEDIA_TYPE = "application/problem+json"


class AppError(Exception):
    """An error the API turns into a problem+json. `title` and `detail` are product text."""

    def __init__(self, *, status_code: int, title: str, detail: str, kind: str = "about:blank") -> None:
        if not detail.strip():
            raise ValueError(f"error `{kind}` without a readable detail")
        super().__init__(detail)
        self.status_code = status_code
        self.title = title
        self.detail = detail
        self.kind = kind


def _problem(
    request: Request,
    status_code: int,
    title: str,
    detail: str,
    kind: str = "about:blank",
    extra: dict[str, Any] | None = None,
) -> JSONResponse:
    body: dict[str, Any] = {
        "type": kind,
        "title": title,
        "status": status_code,
        "detail": detail,
        "instance": str(request.url.path),
    }
    body.update(extra or {})
    return JSONResponse(body, status_code=status_code, media_type=MEDIA_TYPE)


def register_handlers(app: FastAPI) -> None:
    @app.exception_handler(AppError)
    async def _app_error(request: Request, exc: AppError) -> JSONResponse:
        return _problem(request, exc.status_code, exc.title, exc.detail, exc.kind)

    @app.exception_handler(StarletteHTTPException)
    async def _http(request: Request, exc: StarletteHTTPException) -> JSONResponse:
        detail = str(exc.detail) or "Erro na requisição."
        return _problem(request, exc.status_code, detail, detail)

    @app.exception_handler(RequestValidationError)
    async def _validation(request: Request, exc: RequestValidationError) -> JSONResponse:
        fields = ", ".join(".".join(str(p) for p in e.get("loc", ()) if p != "body") for e in exc.errors())
        # Only plain fields: `ctx` may hold the validator's exception, which JSON cannot carry.
        errors = [{k: e[k] for k in ("loc", "msg", "type") if k in e} for e in exc.errors()]
        return _problem(
            request,
            422,
            "Requisição inválida",
            f"Campos inválidos: {fields or 'corpo da requisição'}.",
            "validation",
            {"errors": errors},
        )

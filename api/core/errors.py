"""Errors as `application/problem+json` (RFC 9457). Every domain error carries a `detail` in pt-BR."""

from typing import Any

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

MEDIA_TYPE = "application/problem+json"

#: The framework's own errors (a route that does not exist, a method it does not take) in pt-BR, like ours.
FRAMEWORK_TEXT: dict[int, tuple[str, str]] = {
    404: ("Não encontrado", "Rota não encontrada."),
    405: ("Método não permitido", "Método não permitido para esta rota."),
}
GENERIC_TEXT = ("Erro na requisição", "Erro na requisição.")


class AppError(Exception):
    """An error the API turns into a problem+json. `title` and `detail` are product text."""

    def __init__(
        self,
        *,
        status_code: int,
        title: str,
        detail: str,
        kind: str = "about:blank",
        headers: dict[str, str] | None = None,
    ) -> None:
        if not detail.strip():
            raise ValueError(f"error `{kind}` without a readable detail")
        super().__init__(detail)
        self.status_code = status_code
        self.title = title
        self.detail = detail
        self.kind = kind
        self.headers = headers or {}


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


def error_response(request: Request, error: AppError) -> JSONResponse:
    """The problem+json of `error`, returned rather than raised: the unit of work then commits what was
    written.

    Used where the request must keep its own write even though it fails (a failed login is recorded).
    """
    response = _problem(request, error.status_code, error.title, error.detail, error.kind)
    response.headers.update(error.headers)
    return response


def register_handlers(app: FastAPI) -> None:
    @app.exception_handler(AppError)
    async def _app_error(request: Request, exc: AppError) -> JSONResponse:
        return error_response(request, exc)

    @app.exception_handler(StarletteHTTPException)
    async def _http(request: Request, exc: StarletteHTTPException) -> JSONResponse:
        title, detail = FRAMEWORK_TEXT.get(exc.status_code, GENERIC_TEXT)
        return _problem(request, exc.status_code, title, detail)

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

"""The coach's failures as product text (pt-BR) with a stable `kind`. Same mapping as the panel."""

from api.core.errors import AppError
from api.infra.llm import ProductErrors


def not_configured_error() -> AppError:
    return AppError(
        status_code=503,
        title="Coach indisponível",
        detail="O coach não está configurado: falta a chave OPENROUTER_API_KEY no arquivo .env.",
        kind="coach-not-configured",
    )


def unavailable_error() -> AppError:
    return AppError(
        status_code=503,
        title="Coach indisponível",
        detail="Não foi possível falar com o coach agora. Tente de novo em instantes.",
        kind="coach-unavailable",
    )


def rate_limited_error() -> AppError:
    return AppError(
        status_code=429,
        title="Muitos pedidos",
        detail="Muitos pedidos seguidos. Espere um minuto e tente de novo.",
        kind="rate-limited",
    )


def invalid_answer_error() -> AppError:
    return AppError(
        status_code=502,
        title="Resposta inesperada",
        detail="A resposta veio num formato inesperado. Clique de novo.",
        kind="invalid-answer",
    )


LLM_ERRORS = ProductErrors(
    unavailable=unavailable_error,
    rate_limited=rate_limited_error,
    invalid_answer=invalid_answer_error,
)

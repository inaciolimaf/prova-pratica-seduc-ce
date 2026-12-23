"""The study module's failures as product text (pt-BR) with a stable `kind`. Same mapping as the panel."""

from api.core.errors import AppError
from api.infra.llm import LLMError, LLMRateLimitedError


def not_generated_error() -> AppError:
    return AppError(
        status_code=404,
        title="Ainda não gerado",
        detail="Este conteúdo ainda não foi gerado. Peça a geração para ver aqui.",
        kind="not-generated",
    )


def not_configured_error() -> AppError:
    return AppError(
        status_code=503,
        title="IA indisponível",
        detail="A IA não está configurada: falta a chave OPENROUTER_API_KEY no arquivo .env.",
        kind="ai-not-configured",
    )


def unavailable_error() -> AppError:
    return AppError(
        status_code=503,
        title="IA indisponível",
        detail="Não foi possível falar com a IA agora. Tente de novo em instantes.",
        kind="ai-unavailable",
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


def from_llm_error(error: LLMError) -> AppError:
    if isinstance(error, LLMRateLimitedError):
        return rate_limited_error()
    return unavailable_error()

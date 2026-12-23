"""The panel's failures as product text (pt-BR). Each has a stable `kind` the frontend can branch on."""

from api.core.errors import AppError
from api.infra.llm import LLMError, LLMRateLimitedError

#: A lesson shorter than this cannot be questioned or graded (the same minimum as the frontend).
MIN_TRANSCRIPT_WORDS = 120
#: A drill is shorter than a lesson: 25 words is the least feedback can be given on.
MIN_DRILL_WORDS = 25


def no_key_error() -> AppError:
    return AppError(
        status_code=503,
        title="Banca IA indisponível",
        detail="A banca IA não está configurada: falta a chave OPENROUTER_API_KEY no arquivo .env.",
        kind="panel-not-configured",
    )


def unavailable_error() -> AppError:
    return AppError(
        status_code=503,
        title="Banca IA indisponível",
        detail="Não foi possível falar com a banca IA agora. Tente de novo em instantes.",
        kind="panel-unavailable",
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


def transcript_too_short_error(minimum: int = MIN_TRANSCRIPT_WORDS) -> AppError:
    return AppError(
        status_code=422,
        title="Aula curta demais",
        detail=f"A transcrição precisa ter pelo menos {minimum} palavras.",
        kind="transcript-too-short",
    )


def from_llm_error(error: LLMError) -> AppError:
    if isinstance(error, LLMRateLimitedError):
        return rate_limited_error()
    return unavailable_error()

"""Failures of the model. Messages are for the log; the panel turns them into product text."""


class LLMError(Exception):
    """The model failed, or said something that is not an answer."""

    def __init__(self, message: str) -> None:
        super().__init__(message)
        self.message = message


class LLMUnavailableError(LLMError):
    """No answer: no connection, timeout, or an upstream error status."""


class LLMRateLimitedError(LLMError):
    """The provider refused for too many requests (HTTP 429)."""

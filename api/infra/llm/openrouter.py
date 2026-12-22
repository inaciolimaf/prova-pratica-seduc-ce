"""OpenRouter over its OpenAI-compatible chat completions API. Every request has a timeout."""

import json
from collections.abc import AsyncGenerator
from typing import Any

import httpx

from api.core.log import log
from api.infra.llm.errors import LLMError, LLMRateLimitedError, LLMUnavailableError

_log = log(__name__)

URL = "https://openrouter.ai/api/v1/chat/completions"
#: A panel answer can take minutes; the connection itself must not hang.
TIMEOUT = httpx.Timeout(180.0, connect=10.0)
APP_TITLE = "Ensaio Prova Pratica"


class OpenRouterClient:
    def __init__(self, *, api_key: str, model: str, provider: str | None) -> None:
        self._api_key = api_key
        self._model = model
        self._provider = provider

    def _payload(self, prompt: str, *, stream: bool) -> dict[str, Any]:
        payload: dict[str, Any] = {
            "model": self._model,
            "stream": stream,
            "messages": [{"role": "user", "content": prompt}],
        }
        if self._provider:
            payload["provider"] = {"order": [self._provider], "allow_fallbacks": True}
        return payload

    def _headers(self) -> dict[str, str]:
        return {
            "Authorization": f"Bearer {self._api_key}",
            "Content-Type": "application/json",
            "X-Title": APP_TITLE,
        }

    async def stream(self, prompt: str) -> AsyncGenerator[str, None]:
        async with httpx.AsyncClient(timeout=TIMEOUT) as client:
            try:
                async with client.stream(
                    "POST", URL, json=self._payload(prompt, stream=True), headers=self._headers()
                ) as response:
                    _check_status(response.status_code)
                    async for line in response.aiter_lines():
                        data = _event_data(line)
                        if data is None:
                            continue
                        if data == DONE_MARK:
                            return
                        text = _text_of(data)
                        if text:
                            yield text
            except httpx.HTTPError as error:
                _log.warning("llm.stream_failed", error=type(error).__name__)
                raise LLMUnavailableError(f"stream failed: {type(error).__name__}") from error

    async def complete(self, prompt: str) -> str:
        async with httpx.AsyncClient(timeout=TIMEOUT) as client:
            try:
                response = await client.post(
                    URL, json=self._payload(prompt, stream=False), headers=self._headers()
                )
            except httpx.HTTPError as error:
                _log.warning("llm.complete_failed", error=type(error).__name__)
                raise LLMUnavailableError(f"request failed: {type(error).__name__}") from error
        _check_status(response.status_code)
        return _content(response)


#: The data payload that ends a server-sent stream.
DONE_MARK = "[DONE]"


def _check_status(status: int) -> None:
    if status == 429:
        raise LLMRateLimitedError("OpenRouter answered 429")
    if status >= 400:
        raise LLMUnavailableError(f"OpenRouter answered {status}")


def _event_data(line: str) -> str | None:
    """The payload of a `data:` line; `None` for comments and blank lines."""
    line = line.strip()
    if not line.startswith("data:"):
        return None
    return line[len("data:") :].strip()


def _text_of(data: str) -> str | None:
    """The text a chunk carries. A chunk that reports an error raises, as the legacy page did."""
    try:
        event = json.loads(data)
    except ValueError:
        return None
    if not isinstance(event, dict):
        return None
    if event.get("error") is not None:
        raise LLMError(_error_message(event["error"]))
    return _delta(event)


def _error_message(error: object) -> str:
    if isinstance(error, dict) and isinstance(error.get("message"), str):
        return str(error["message"])
    return "upstream error"


def _delta(event: dict[str, Any]) -> str | None:
    """The text of the first choice. A chunk without choices is a keep-alive; a malformed one is an error."""
    if "choices" not in event:
        return None
    choices = event["choices"]
    if not isinstance(choices, list):
        raise LLMError("malformed choices")
    if not choices:
        return None
    first = choices[0]
    if not isinstance(first, dict):
        raise LLMError("malformed choices")
    delta = first.get("delta")
    if delta is None:
        return None
    if not isinstance(delta, dict):
        raise LLMError("malformed choices")
    content = delta.get("content")
    return content if isinstance(content, str) and content else None


def _content(response: httpx.Response) -> str:
    try:
        body = response.json()
        content = body["choices"][0]["message"]["content"]
    except (ValueError, KeyError, IndexError, TypeError) as error:
        raise LLMUnavailableError("answer without content") from error
    return content if isinstance(content, str) else ""

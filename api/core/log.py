"""Structured log with structlog: JSON in production, readable in the terminal elsewhere."""

import logging
from typing import Any

import structlog


def configure_log(*, environment: str, level: int = logging.INFO) -> None:
    chain: list[Any] = [
        structlog.processors.add_log_level,
        structlog.processors.TimeStamper(fmt="iso"),
    ]
    if environment == "production":
        chain.append(structlog.processors.JSONRenderer())
    else:
        chain.append(structlog.dev.ConsoleRenderer())
    structlog.configure(
        processors=chain,
        wrapper_class=structlog.make_filtering_bound_logger(level),
        cache_logger_on_first_use=False,
    )


def log(name: str) -> Any:
    return structlog.get_logger(name)

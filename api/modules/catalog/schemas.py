"""Catalog DTOs as the API sends them (camelCase)."""

from api.core.schema import CamelModel


class SubjectDto(CamelModel):
    name: str
    themes2018: list[str]
    syllabus2026: list[str]


class Stat2018Dto(CamelModel):
    subject: str
    candidates: int
    eliminated_pct: float
    median: float

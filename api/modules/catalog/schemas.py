"""Catalog DTOs as the API sends them (camelCase)."""

from typing import Literal

from api.core.schema import CamelModel

#: Which list of a subject a topic comes from: the 2018 themes or the 2026 syllabus.
TopicKind = Literal["t2018", "p2026"]


class SubjectDto(CamelModel):
    name: str
    themes2018: list[str]
    syllabus2026: list[str]


class Stat2018Dto(CamelModel):
    subject: str
    candidates: int
    eliminated_pct: float
    median: float


class ReferenceDto(CamelModel):
    """A curated reference: the id the generated content cites, and its citation as written."""

    id: str
    citation: str


class TopicDto(CamelModel):
    """A topic of a subject: the list it is in (`kind`), its position in that list and its text."""

    subject: str
    kind: TopicKind
    index: int
    text: str

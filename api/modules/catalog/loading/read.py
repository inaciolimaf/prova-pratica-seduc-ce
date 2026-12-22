"""Reads `data/themes-and-syllabus.json` once. Key order of the file is the order of the subjects."""

from pathlib import Path

from pydantic import BaseModel, TypeAdapter

from api.modules.catalog.schemas import SubjectDto


class _SourceSubject(BaseModel):
    t2018: list[str]
    p2026: list[str]


_SOURCE = TypeAdapter(dict[str, _SourceSubject])


def load_catalog(path: Path) -> tuple[SubjectDto, ...]:
    raw = _SOURCE.validate_json(path.read_bytes())
    return tuple(
        SubjectDto(name=name, themes2018=subject.t2018, syllabus2026=subject.p2026)
        for name, subject in raw.items()
    )

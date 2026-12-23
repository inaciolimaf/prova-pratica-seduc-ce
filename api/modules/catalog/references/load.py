"""Reads `data/references.json` once at startup. Ids are unique: the model cites them by id."""

from dataclasses import dataclass, field
from pathlib import Path

from pydantic import BaseModel, ConfigDict, TypeAdapter

from api.modules.catalog.schemas import ReferenceDto


class _SourceReferences(BaseModel):
    model_config = ConfigDict(extra="ignore")

    common: list[ReferenceDto]
    subjects: dict[str, list[ReferenceDto]]


_SOURCE = TypeAdapter(_SourceReferences)


@dataclass(frozen=True)
class ReferenceBook:
    """The curated references: the `common` ones for every subject, and the ones of each subject."""

    common: tuple[ReferenceDto, ...]
    subjects: dict[str, tuple[ReferenceDto, ...]] = field(default_factory=dict)

    def ids(self) -> list[str]:
        return [item.id for item in (*self.common, *(r for group in self.subjects.values() for r in group))]


def load_references(path: Path) -> ReferenceBook:
    raw = _SOURCE.validate_json(path.read_bytes())
    book = ReferenceBook(
        common=tuple(raw.common),
        subjects={name: tuple(items) for name, items in raw.subjects.items()},
    )
    if len(book.ids()) != len(set(book.ids())):
        raise ValueError("data/references.json repeats a reference id")
    return book

"""FastAPI dependencies of the catalog: what `create_app` loaded at startup."""

from typing import Annotated

from fastapi import Depends, Request

from api.modules.catalog.references.load import ReferenceBook
from api.modules.catalog.schemas import SubjectDto


def get_subjects(request: Request) -> tuple[SubjectDto, ...]:
    subjects: tuple[SubjectDto, ...] = request.app.state.subjects
    return subjects


def get_references(request: Request) -> ReferenceBook:
    book: ReferenceBook = request.app.state.references
    return book


SubjectsDep = Annotated[tuple[SubjectDto, ...], Depends(get_subjects)]
ReferencesDep = Annotated[ReferenceBook, Depends(get_references)]

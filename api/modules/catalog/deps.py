"""FastAPI dependencies of the catalog: the subjects loaded when the application started."""

from typing import Annotated

from fastapi import Depends, Request

from api.modules.catalog.schemas import SubjectDto


def get_subjects(request: Request) -> tuple[SubjectDto, ...]:
    subjects: tuple[SubjectDto, ...] = request.app.state.subjects
    return subjects


SubjectsDep = Annotated[tuple[SubjectDto, ...], Depends(get_subjects)]

"""HTTP of the catalog. The logic lives in `loading/`, `references/`, `topics.py` and `statistics/`."""

from fastapi import APIRouter

from api.modules.catalog.deps import ReferencesDep, SubjectsDep
from api.modules.catalog.schemas import ReferenceDto, Stat2018Dto, SubjectDto
from api.modules.catalog.statistics.rows import STATS_2018
from api.modules.catalog.topics import allowed_references

router = APIRouter(prefix="/api", tags=["catalog"])


@router.get("/subjects", response_model=list[SubjectDto], summary="Subjects with their themes")
async def list_subjects(subjects: SubjectsDep) -> list[SubjectDto]:
    return list(subjects)


@router.get("/stats-2018", response_model=list[Stat2018Dto], summary="2018 exam statistics per subject")
async def stats_2018() -> list[Stat2018Dto]:
    return list(STATS_2018)


@router.get(
    "/subjects/{subject}/references",
    response_model=list[ReferenceDto],
    summary="Curated references a generated item of this subject may cite",
)
async def subject_references(subject: str, subjects: SubjectsDep, book: ReferencesDep) -> list[ReferenceDto]:
    return list(allowed_references(subjects, book, subject))

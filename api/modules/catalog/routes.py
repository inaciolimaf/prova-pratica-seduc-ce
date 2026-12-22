"""HTTP of the catalog. The logic lives in `loading/` and `statistics/`."""

from fastapi import APIRouter

from api.modules.catalog.deps import SubjectsDep
from api.modules.catalog.schemas import Stat2018Dto, SubjectDto
from api.modules.catalog.statistics.rows import STATS_2018

router = APIRouter(prefix="/api", tags=["catalog"])


@router.get("/subjects", response_model=list[SubjectDto], summary="Subjects with their themes")
async def list_subjects(subjects: SubjectsDep) -> list[SubjectDto]:
    return list(subjects)


@router.get("/stats-2018", response_model=list[Stat2018Dto], summary="2018 exam statistics per subject")
async def stats_2018() -> list[Stat2018Dto]:
    return list(STATS_2018)

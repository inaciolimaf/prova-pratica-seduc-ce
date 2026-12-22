"""Public interface of the catalog: the subjects and themes loaded at startup, and the 2018 statistics."""

from api.modules.catalog.loading.read import load_catalog
from api.modules.catalog.schemas import Stat2018Dto, SubjectDto
from api.modules.catalog.statistics.rows import STATS_2018

__all__ = ["STATS_2018", "Stat2018Dto", "SubjectDto", "load_catalog"]

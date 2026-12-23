"""Public interface of the catalog: subjects and themes loaded at startup, the 2018 statistics, the curated
references and the topic resolution. Other code imports only from here."""

from api.modules.catalog.deps import ReferencesDep, SubjectsDep
from api.modules.catalog.loading.read import load_catalog
from api.modules.catalog.references.load import ReferenceBook, check_reference_subjects, load_references
from api.modules.catalog.schemas import ReferenceDto, Stat2018Dto, SubjectDto, TopicDto, TopicKind
from api.modules.catalog.statistics.rows import STATS_2018
from api.modules.catalog.topics import allowed_references, cite, resolve_topic

__all__ = [
    "STATS_2018",
    "ReferenceBook",
    "ReferenceDto",
    "ReferencesDep",
    "Stat2018Dto",
    "SubjectDto",
    "SubjectsDep",
    "TopicDto",
    "TopicKind",
    "allowed_references",
    "check_reference_subjects",
    "cite",
    "load_catalog",
    "load_references",
    "resolve_topic",
]

"""HTTP of the study module. GET reads the cached item (404 `not-generated` until made); POST makes it."""

from datetime import UTC, datetime

from fastapi import APIRouter

from api.modules.catalog import ReferencesDep, SubjectsDep, TopicKind, allowed_references, resolve_topic
from api.modules.study.cached import generate_cached, item_key, read_cached
from api.modules.study.deps import CacheDep, OptionalLlmDep, require_llm
from api.modules.study.guide import generate_guide
from api.modules.study.lesson import generate_lesson
from api.modules.study.prompts import GUIDE_VERSION, LESSON_VERSION
from api.modules.study.schemas import GuideDto, LessonDto

router = APIRouter(prefix="/api/topics", tags=["study"])

TOPIC = "/{subject}/{kind}/{index}"


@router.get(TOPIC + "/study", response_model=GuideDto, summary="The cached study guide")
async def read_guide(
    subject: str, kind: TopicKind, index: int, subjects: SubjectsDep, book: ReferencesDep, cache: CacheDep
) -> GuideDto:
    topic = resolve_topic(subjects, subject, kind, index)
    allowed = allowed_references(subjects, book, subject)
    return await read_cached(cache, item_key("study", topic, allowed, GUIDE_VERSION), GuideDto)


@router.post(
    TOPIC + "/study", response_model=GuideDto, summary="Makes the study guide (or returns the cached one)"
)
async def create_guide(
    subject: str,
    kind: TopicKind,
    index: int,
    subjects: SubjectsDep,
    book: ReferencesDep,
    cache: CacheDep,
    llm: OptionalLlmDep,
) -> GuideDto:
    topic = resolve_topic(subjects, subject, kind, index)
    allowed = allowed_references(subjects, book, subject)
    return await generate_cached(
        cache,
        item_key("study", topic, allowed, GUIDE_VERSION),
        GuideDto,
        lambda: generate_guide(require_llm(llm), topic, allowed, datetime.now(UTC)),
    )


@router.get(TOPIC + "/model-lesson", response_model=LessonDto, summary="The cached model lesson")
async def read_lesson(
    subject: str, kind: TopicKind, index: int, subjects: SubjectsDep, book: ReferencesDep, cache: CacheDep
) -> LessonDto:
    topic = resolve_topic(subjects, subject, kind, index)
    allowed = allowed_references(subjects, book, subject)
    return await read_cached(cache, item_key("model-lesson", topic, allowed, LESSON_VERSION), LessonDto)


@router.post(
    TOPIC + "/model-lesson",
    response_model=LessonDto,
    summary="Makes the model lesson (or returns the cached one)",
)
async def create_lesson(
    subject: str,
    kind: TopicKind,
    index: int,
    subjects: SubjectsDep,
    book: ReferencesDep,
    cache: CacheDep,
    llm: OptionalLlmDep,
) -> LessonDto:
    topic = resolve_topic(subjects, subject, kind, index)
    allowed = allowed_references(subjects, book, subject)
    return await generate_cached(
        cache,
        item_key("model-lesson", topic, allowed, LESSON_VERSION),
        LessonDto,
        lambda: generate_lesson(require_llm(llm), topic, allowed),
    )

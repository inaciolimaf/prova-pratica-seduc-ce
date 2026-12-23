"""The six answers the real model (DeepSeek through OpenRouter) gave, as they came. Every one must read into the
output contract: before the tolerant readers, five of six were refused and the user got a 502."""

from datetime import UTC, datetime
from pathlib import Path

import pytest

from api.core.config import settings
from api.modules.catalog import allowed_references, load_catalog, load_references, resolve_topic
from api.modules.study.guide import parse_guide
from api.modules.study.lesson import parse_lesson
from api.modules.study.schemas import GuideDto, LessonDto

FIXTURES = Path(__file__).parent.parent / "fixtures" / "real_answers"
#: file name -> (subject, kind, index), as the topic was asked.
TOPICS = {
    "guide-matemática-t2018-0.txt": ("Matemática", "t2018", 0),
    "guide-história-p2026-0.txt": ("História", "p2026", 0),
    "guide-língua-t2018-2.txt": ("Língua Inglesa", "t2018", 2),
    "lesson-biologia-t2018-1.txt": ("Biologia", "t2018", 1),
    "lesson-língua-t2018-0.txt": ("Língua Portuguesa", "t2018", 0),
    "lesson-física-p2026-3.txt": ("Física", "p2026", 3),
}


@pytest.fixture(scope="module")
def catalog() -> tuple[object, object]:
    cfg = settings()
    return load_catalog(cfg.data_path), load_references(cfg.references_path)


def test_all_six_real_answers_are_on_disk() -> None:
    assert sorted(path.name for path in FIXTURES.glob("*.txt")) == sorted(TOPICS)


@pytest.mark.parametrize("name", sorted(TOPICS))
def test_a_real_answer_reads_into_its_output_contract(name: str, catalog: tuple[object, object]) -> None:
    subjects, book = catalog
    subject, kind, index = TOPICS[name]
    topic = resolve_topic(subjects, subject, kind, index)  # type: ignore[arg-type]
    allowed = allowed_references(subjects, book, subject)  # type: ignore[arg-type]
    text = (FIXTURES / name).read_text(encoding="utf-8")
    if name.startswith("guide"):
        guide = parse_guide(text, topic, allowed, datetime.now(UTC))
        assert isinstance(guide, GuideDto)
        assert guide.references
    else:
        lesson = parse_lesson(text, topic, allowed)
        assert isinstance(lesson, LessonDto)
        assert lesson.script[-1].to_min == 20

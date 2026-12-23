import json
from datetime import UTC, datetime

import pytest

from api.modules.catalog import ReferenceDto, TopicDto
from api.modules.study.guide import parse_guide
from api.modules.study.lesson import parse_lesson
from api.modules.study.schemas import LessonDto
from tests.factories import guide_answer, lesson_answer

TOPIC = TopicDto(subject="Matemática", kind="t2018", index=0, text="Frações")
ALLOWED = (
    ReferenceDto(id="bncc", citation="BNCC."),
    ReferenceDto(id="iezzi-fundamentos", citation="IEZZI."),
    ReferenceDto(id="lima-matematica-em", citation="LIMA."),
    ReferenceDto(id="freire", citation="FREIRE."),
)
NOW = datetime(2026, 12, 23, tzinfo=UTC)


def _guide(**overrides: object) -> str:
    return json.dumps(guide_answer(**overrides))


def _lesson(**overrides: object) -> str:
    return json.dumps(lesson_answer(**overrides))


def test_a_guide_is_read_from_a_fenced_answer_with_prose_around() -> None:
    text = "Claro!\n```json\n" + _guide() + "\n```\nPronto."
    guide = parse_guide(text, TOPIC, ALLOWED, NOW)
    assert guide is not None
    assert [item.id for item in guide.references] == ["iezzi-fundamentos", "bncc"]
    assert guide.generated_at == NOW


def test_a_guide_keeps_at_most_three_references() -> None:
    text = _guide(referenceIds=["bncc", "iezzi-fundamentos", "lima-matematica-em", "freire"])
    guide = parse_guide(text, TOPIC, ALLOWED, NOW)
    assert guide is not None
    assert len(guide.references) == 3


@pytest.mark.parametrize(
    "text",
    [
        "sem json nenhum",
        _guide(referenceIds=["ninguem"]),
        _guide(referenceIds=[]),
        _guide(essentials=["só um"]),
        _guide(keyConcepts=[{"term": "x", "meaning": "y"}]),
        _guide(commonMistakes=["um"]),
        _guide(likelyQuestions=[{"question": "q", "answer": "a"}]),
        _guide(everydayExample=None),
    ],
)
def test_a_guide_that_breaks_a_rule_is_not_accepted(text: str) -> None:
    assert parse_guide(text, TOPIC, ALLOWED, NOW) is None


def test_a_lesson_is_read_and_its_plan_cites_the_resolved_references() -> None:
    lesson = parse_lesson(_lesson(referenceIds=["lima-matematica-em", "nao-existe"]), TOPIC, ALLOWED)
    assert lesson is not None
    assert lesson.plan.references == "LIMA."
    assert [segment.to_min for segment in lesson.script] == [2, 6, 15, 18, 20]


@pytest.mark.parametrize(
    "text",
    [
        "sem json",
        _lesson(referenceIds=["nao-existe"]),
        _lesson(whyItWorks=["uma só"]),
        _lesson(script=[{"fromMin": 0, "toMin": 20, "phase": "meio", "say": "s", "board": "b"}]),
        _lesson(script=[{"fromMin": 0, "toMin": 20, "phase": "abertura", "say": None, "board": "b"}]),
        _lesson(board={"left": "a", "center": "b"}),
    ],
)
def test_a_lesson_that_breaks_a_rule_is_not_accepted(text: str) -> None:
    assert parse_lesson(text, TOPIC, ALLOWED) is None


def _segment(start: int, end: int) -> dict[str, object]:
    return {"fromMin": start, "toMin": end, "phase": "abertura", "say": "s", "board": "b"}


@pytest.mark.parametrize(
    "script",
    [
        [_segment(1, 20)],  # does not start at 0
        [_segment(0, 19)],  # does not end at 20
        [_segment(0, 10), _segment(11, 20)],  # a gap
        [_segment(0, 11), _segment(10, 20)],  # an overlap
        [_segment(0, 0), _segment(0, 20)],  # an empty segment
    ],
)
def test_the_script_must_cover_the_twenty_minutes_exactly(script: list[dict[str, object]]) -> None:
    assert parse_lesson(_lesson(script=script), TOPIC, ALLOWED) is None


def test_a_script_covering_the_twenty_minutes_is_accepted() -> None:
    script = [_segment(0, 10), _segment(10, 20)]
    lesson = parse_lesson(_lesson(script=script), TOPIC, ALLOWED)
    assert isinstance(lesson, LessonDto)
    assert len(lesson.script) == 2

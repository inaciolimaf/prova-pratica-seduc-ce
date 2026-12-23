"""What the tolerant readers accept from a model answer, and what they still refuse (the rules the DTOs keep)."""

import json
from datetime import UTC, datetime
from typing import Any

import pytest
from structlog.testing import capture_logs

from api.infra.llm.json_answer import _text
from api.modules.catalog import ReferenceDto, TopicDto
from api.modules.study.guide import parse_guide
from api.modules.study.lesson import parse_lesson
from tests.factories import guide_answer, lesson_answer

TOPIC = TopicDto(subject="Matemática", kind="t2018", index=0, text="Frações")
ALLOWED = (ReferenceDto(id="bncc", citation="BNCC."), ReferenceDto(id="lima-matematica-em", citation="LIMA."))
NOW = datetime(2026, 12, 23, tzinfo=UTC)
SENTENCES = "Frase um é a primeira. Frase dois vem depois. Frase três fecha a ideia. Frase quatro amplia. Frase cinco. Frase seis."


def _guide(**overrides: Any) -> str:
    return json.dumps(guide_answer(**overrides))


def _lesson(**overrides: Any) -> str:
    return json.dumps(lesson_answer(**overrides))


def test_essentials_as_one_text_are_split_into_sentence_groups() -> None:
    guide = parse_guide(_guide(essentials=SENTENCES), TOPIC, ALLOWED, NOW)
    assert guide is not None
    assert len(guide.essentials) == 6
    assert " ".join(guide.essentials) == SENTENCES


def test_essentials_as_paragraphs_keep_the_paragraphs() -> None:
    text = "Primeiro parágrafo.\n\nSegundo parágrafo.\n\nTerceiro parágrafo."
    guide = parse_guide(_guide(essentials=text), TOPIC, ALLOWED, NOW)
    assert guide is not None
    assert guide.essentials == ["Primeiro parágrafo.", "Segundo parágrafo.", "Terceiro parágrafo."]


def test_a_bulleted_text_loses_its_bullets() -> None:
    text = "- primeiro item\n- segundo item\n- terceiro item"
    guide = parse_guide(_guide(essentials=text), TOPIC, ALLOWED, NOW)
    assert guide is not None
    assert guide.essentials == ["primeiro item", "segundo item", "terceiro item"]


def test_a_list_longer_than_the_maximum_is_cut() -> None:
    items = [f"erro {n}" for n in range(8)]
    guide = parse_guide(_guide(commonMistakes=items), TOPIC, ALLOWED, NOW)
    assert guide is not None
    assert guide.common_mistakes == items[:5]


def test_blank_items_are_dropped_before_the_count() -> None:
    items = ["", "  ", "um", "dois", "três"]
    guide = parse_guide(_guide(commonMistakes=items), TOPIC, ALLOWED, NOW)
    assert guide is not None
    assert guide.common_mistakes == ["um", "dois", "três"]


def test_snake_case_keys_read_as_camel_case() -> None:
    answer = guide_answer()
    snake = {
        "essentials": answer["essentials"],
        "key_concepts": answer["keyConcepts"],
        "everyday_example": answer["everydayExample"],
        "common_mistakes": answer["commonMistakes"],
        "likely_questions": answer["likelyQuestions"],
        "reference_ids": answer["referenceIds"],
    }
    guide = parse_guide(json.dumps(snake), TOPIC, ALLOWED, NOW)
    assert guide is not None
    assert guide.everyday_example == answer["everydayExample"]


def test_numbers_as_text_and_floats_are_minutes() -> None:
    script = [
        {"fromMin": "0", "toMin": 2.0, "phase": "abertura", "say": "a", "board": "a"},
        {"fromMin": "2", "toMin": "20", "phase": "desenvolvimento", "say": "b", "board": "b"},
    ]
    lesson = parse_lesson(_lesson(script=script), TOPIC, ALLOWED)
    assert lesson is not None
    assert [(s.from_min, s.to_min) for s in lesson.script] == [(0, 2), (2, 20)]


def test_a_segment_out_of_order_is_sorted_before_the_coverage_is_checked() -> None:
    script = [
        {"fromMin": 2, "toMin": 20, "phase": "desenvolvimento", "say": "b", "board": "b"},
        {"fromMin": 0, "toMin": 2, "phase": "abertura", "say": "a", "board": "a"},
    ]
    lesson = parse_lesson(_lesson(script=script), TOPIC, ALLOWED)
    assert lesson is not None
    assert [s.phase for s in lesson.script] == ["abertura", "desenvolvimento"]


def test_a_real_gap_in_the_script_is_still_refused() -> None:
    script = [
        {"fromMin": 0, "toMin": 2, "phase": "abertura", "say": "a", "board": "a"},
        {"fromMin": 3, "toMin": 20, "phase": "desenvolvimento", "say": "b", "board": "b"},
    ]
    assert parse_lesson(_lesson(script=script), TOPIC, ALLOWED) is None


@pytest.mark.parametrize(
    ("label", "phase"),
    [
        ("Abertura", "abertura"),
        ("INTRODUCAO", "introdução"),
        (" Introdução ", "introdução"),
        ("Conclusão", "síntese"),
        ("Exercício", "atividade"),
    ],
)
def test_phase_labels_are_normalised_to_the_allowed_set(label: str, phase: str) -> None:
    script = [{"fromMin": 0, "toMin": 20, "phase": label, "say": "a", "board": "a"}]
    lesson = parse_lesson(_lesson(script=script), TOPIC, ALLOWED)
    assert lesson is not None
    assert lesson.script[0].phase == phase


def test_an_unknown_phase_label_is_refused() -> None:
    script = [{"fromMin": 0, "toMin": 20, "phase": "aquecimento", "say": "a", "board": "a"}]
    assert parse_lesson(_lesson(script=script), TOPIC, ALLOWED) is None


def test_a_text_objective_is_read_and_a_list_objective_is_joined() -> None:
    plan = {"objectives": ["identificar", "comparar"], "content": "c", "methodology": "m", "assessment": "a"}
    lesson = parse_lesson(_lesson(plan=plan), TOPIC, ALLOWED)
    assert lesson is not None
    assert lesson.plan.objectives == "identificar; comparar"


def test_why_it_works_as_one_text_is_split_into_at_least_two_items() -> None:
    lesson = parse_lesson(_lesson(whyItWorks=SENTENCES), TOPIC, ALLOWED)
    assert lesson is not None
    assert len(lesson.why_it_works) == 4


def test_an_empty_text_is_refused() -> None:
    assert parse_guide(_guide(everydayExample="   "), TOPIC, ALLOWED, NOW) is None
    assert parse_lesson(_lesson(cut=""), TOPIC, ALLOWED) is None


def test_a_refused_answer_is_logged_with_its_rule_and_not_its_text() -> None:
    with capture_logs() as logs:
        assert parse_guide(_guide(commonMistakes=["um"]), TOPIC, ALLOWED, NOW) is None
    events = [entry for entry in logs if entry["event"] == "llm.answer_rejected"]
    assert events and events[0]["feature"] == "study-guide"
    assert any("common_mistakes" in problem for problem in events[0]["problems"])
    assert "um" not in str(events[0]["problems"])


def test_an_answer_without_json_is_logged_as_no_json() -> None:
    with capture_logs() as logs:
        assert parse_guide("sem json", TOPIC, ALLOWED, NOW) is None
    assert logs[0]["problems"] == ["no-json"]


def test_a_list_of_sentences_is_joined_without_doubled_marks() -> None:
    assert (
        _text(["Identificar a respiração.", "Explicar a equação."])
        == "Identificar a respiração; Explicar a equação"
    )

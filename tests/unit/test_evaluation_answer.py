"""The grading answer as the model writes it: numbers where text is asked, "sim" for a flag, five aspects."""

import json
from typing import Any

import pytest

from api.modules.panel.evaluation.answer import parse_evaluation


def _grades(count: int = 5) -> list[dict[str, Any]]:
    return [{"aspecto": letter, "nota": 1, "comentario": "ok"} for letter in "abcde"[:count]]


def _answer(**overrides: Any) -> str:
    raw: dict[str, Any] = {"pedagogica": _grades(), "especifica1": _grades(), "resumo": "Aula boa."}
    raw.update(overrides)
    return json.dumps(raw)


@pytest.mark.parametrize("value", ["sim", "Sim", " SIM ", "true", "1", "yes"])
def test_a_flag_written_as_a_word_for_yes_is_true(value: str) -> None:
    parsed = parse_evaluation(_answer(fora_do_tema=value))
    assert parsed is not None
    assert parsed.fora_do_tema is True


@pytest.mark.parametrize("value", ["não", "nao", "false", "0", None])
def test_a_flag_written_as_a_word_for_no_is_false(value: object) -> None:
    parsed = parse_evaluation(_answer(fora_do_tema=value))
    assert parsed is not None
    assert parsed.fora_do_tema is False


def test_a_flag_that_is_neither_yes_nor_no_is_an_invalid_answer() -> None:
    assert parse_evaluation(_answer(fora_do_tema="talvez")) is None


def test_numbers_and_booleans_in_text_fields_become_text() -> None:
    parsed = parse_evaluation(
        _answer(resumo=2, tempo=12.5, quadro=True, pontos_fortes=[5, "clareza"], alerta_eliminacao=["a", 3])
    )
    assert parsed is not None
    assert parsed.resumo == "2"
    assert parsed.tempo == "12.5"
    assert parsed.quadro == "true"
    assert parsed.pontos_fortes == ["5", "clareza"]
    assert parsed.alerta_eliminacao == "a; 3"


def test_a_false_boolean_in_a_text_field_is_the_word_false() -> None:
    parsed = parse_evaluation(_answer(quadro=False, tempo=0))
    assert parsed is not None
    assert parsed.quadro == "false"
    assert parsed.tempo == "0"


def test_an_object_where_text_is_asked_is_an_invalid_answer() -> None:
    assert parse_evaluation(_answer(resumo={"texto": "x"})) is None


def test_an_answer_with_fewer_than_five_pedagogical_aspects_is_invalid() -> None:
    assert parse_evaluation(_answer(pedagogica=_grades(4))) is None
    assert parse_evaluation(_answer(pedagogica=[])) is None


def test_an_answer_with_fewer_than_five_specific_aspects_is_invalid() -> None:
    assert parse_evaluation(_answer(especifica1=_grades(3))) is None
    assert parse_evaluation(_answer(especifica1=[])) is None


def test_a_second_examiner_is_optional_but_when_given_needs_five_aspects() -> None:
    assert parse_evaluation(_answer(especifica2=[])) is not None
    assert parse_evaluation(_answer(especifica2=_grades(5))) is not None
    assert parse_evaluation(_answer(especifica2=_grades(2))) is None

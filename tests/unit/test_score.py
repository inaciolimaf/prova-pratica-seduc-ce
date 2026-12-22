import json

import pytest

from api.modules.panel.evaluation.answer import ModelEvaluation, parse_evaluation
from api.modules.panel.evaluation.build import to_evaluation
from api.modules.panel.evaluation.score import ELIMINATION_SCORE, as_number, clamp_grade, round2


def _grades(values: list[object], prefix: str = "") -> list[dict[str, object]]:
    return [
        {"aspecto": letter, "nota": value, "comentario": f"{prefix}{letter}"}
        for letter, value in zip("abcde", values, strict=False)
    ]


def _model(**overrides: object) -> ModelEvaluation:
    raw: dict[str, object] = {
        "fora_do_tema": False,
        "pedagogica": _grades([1.5, 1.5, 1.5, 1.5, 1.5]),
        "especifica1": _grades([3.5, 3.5, 3.5, 3.5, 3.5]),
        "especifica2": _grades([3.5, 3.5, 3.5, 3.5, 3.5]),
        "resumo": "Resumo",
    }
    raw.update(overrides)
    model = ModelEvaluation.model_validate(raw)
    return model


def test_perfect_lesson_scores_25() -> None:
    result = to_evaluation(_model())
    assert result.pedagogical_total == 7.5
    assert result.specific_total == 17.5
    assert result.score == 25.0
    assert result.eliminated is False


def test_grades_are_clamped_and_comma_decimals_are_read() -> None:
    result = to_evaluation(
        _model(pedagogica=_grades([9, -2, "1,2", None, "abc"]), especifica1=_grades([4, 0, 0, 0, 0]))
    )
    assert [g.grade for g in result.pedagogical] == [1.5, 0.0, 1.2, 0.0, 0.0]
    assert [g.grade for g in result.specific1] == [3.5, 0.0, 0.0, 0.0, 0.0]


def test_only_first_five_aspects_count() -> None:
    result = to_evaluation(_model(pedagogica=_grades([1.0, 1.0, 1.0, 1.0, 1.0]) + _grades([1.5])))
    assert len(result.pedagogical) == 5
    assert result.pedagogical_total == 5.0


def test_missing_second_examiner_uses_the_first_one() -> None:
    result = to_evaluation(_model(especifica2=[], especifica1=_grades([2, 2, 2, 2, 2])))
    assert result.specific_total == 10.0
    assert result.specific2 == []


def test_average_of_the_two_examiners() -> None:
    result = to_evaluation(_model(especifica1=_grades([3.5] * 5), especifica2=_grades([1.0] * 5)))
    assert result.specific_total == 11.25
    assert result.score == round2(7.5 + 11.25)


def test_a_score_of_exactly_the_elimination_score_is_not_eliminated() -> None:
    at_the_line = to_evaluation(
        _model(pedagogica=_grades([0.5] * 5), especifica1=_grades([2] * 5), especifica2=[])
    )
    assert at_the_line.score == ELIMINATION_SCORE
    assert at_the_line.eliminated is False


def test_below_elimination_score_or_off_topic_is_eliminated() -> None:
    low = to_evaluation(
        _model(pedagogica=_grades([0] * 5), especifica1=_grades([1] * 5), especifica2=_grades([1] * 5))
    )
    assert low.score < ELIMINATION_SCORE
    assert low.eliminated is True
    off = to_evaluation(_model(fora_do_tema=True))
    assert off.score == 25.0
    assert off.eliminated is True


def test_structure_and_lists_are_mapped_and_capped() -> None:
    result = to_evaluation(
        _model(
            estrutura={"introducao": "presente", "desenvolvimento": "boa", "conclusao": None},
            pontos_fortes=["a", "b", "c", "d", "e", "f"],
            melhorias=[{"problema": f"p{i}", "como_corrigir": f"c{i}"} for i in range(8)],
            proximo_ensaio=None,
        )
    )
    assert result.structure.conclusion == ""
    assert len(result.strengths) == 5
    assert len(result.improvements) == 6
    assert result.improvements[0].fix == "c0"
    assert result.next_rehearsal == ""


def test_parse_evaluation_rejects_missing_grades_lists() -> None:
    assert parse_evaluation('{"fora_do_tema": false}') is None
    assert parse_evaluation("não é json") is None
    assert parse_evaluation("[]") is None


def test_parse_evaluation_reads_a_fenced_answer() -> None:
    grades = [{"aspecto": letter, "nota": 1.5, "comentario": ""} for letter in "abcde"]
    text = "```json\n" + json.dumps({"pedagogica": grades, "especifica1": grades}) + "\n```"
    parsed = parse_evaluation(text)
    assert parsed is not None
    assert len(parsed.pedagogica) == 5


@pytest.mark.parametrize(
    ("value", "expected"),
    [(1, 1.0), (2.5, 2.5), (True, 0.0), ("1,5", 1.5), (" 2 ", 2.0), ("x", 0.0), (None, 0.0), ([], 0.0)],
)
def test_as_number(value: object, expected: float) -> None:
    assert as_number(value) == expected


def test_clamp_grade_handles_non_finite_numbers() -> None:
    assert clamp_grade(float("nan"), 3.5) == 0.0
    assert clamp_grade(float("inf"), 3.5) == 0.0
    assert clamp_grade(1.234, 3.5) == 1.23
    assert round2(2.345) == 2.35

import json

from api.modules.catalog import ReferenceDto
from api.modules.coach.step import parse_step
from api.modules.panel.drills.feedback import parse_feedback
from api.modules.panel.drills.question import parse_drill_question
from tests.factories import DRILL_QUESTION_ANSWER, drill_feedback_answer, plan_step_answer

ALLOWED = (ReferenceDto(id="bncc", citation="BNCC."), ReferenceDto(id="iezzi", citation="IEZZI."))


def test_a_plan_step_with_options_keeps_at_most_three() -> None:
    text = json.dumps(plan_step_answer(options=["a", "b", "c", "d"]))
    step = parse_step(text, "cut", ALLOWED)
    assert step is not None
    assert step.options == ["a", "b", "c"]


def test_a_plan_step_without_json_is_not_accepted() -> None:
    assert parse_step("nada", "cut", ALLOWED) is None


def test_the_references_step_cites_only_the_allowed_ids() -> None:
    text = json.dumps(plan_step_answer(referenceIds=["iezzi", "x", "bncc"]))
    step = parse_step(text, "references", ALLOWED)
    assert step is not None
    assert step.suggestion == "IEZZI.\nBNCC."
    assert step.options == []


def test_the_references_step_without_an_allowed_id_is_not_accepted() -> None:
    text = json.dumps(plan_step_answer(referenceIds=["x"]))
    assert parse_step(text, "references", ALLOWED) is None


def test_a_text_where_the_options_list_goes_is_read_as_one_option() -> None:
    text = json.dumps(plan_step_answer(options="uma string"))
    step = parse_step(text, "cut", ALLOWED)
    assert step is not None
    assert step.options == ["uma string"]


def test_a_plan_step_with_four_tips_keeps_three_and_is_not_refused() -> None:
    text = json.dumps(plan_step_answer(tips=["um", "dois", "três", "quatro"]))
    step = parse_step(text, "cut", ALLOWED)
    assert step is not None
    assert step.tips == ["um", "dois", "três"]


def test_feedback_is_read_and_its_verdict_is_normalised() -> None:
    feedback = parse_feedback(json.dumps(drill_feedback_answer(verdict=" Refazer ")))
    assert feedback is not None
    assert feedback.verdict == "refazer"
    assert feedback.next_try == "Diga o exemplo logo no início."


def test_feedback_with_an_unknown_verdict_or_no_fix_is_not_accepted() -> None:
    assert parse_feedback("nada") is None
    assert parse_feedback(json.dumps(drill_feedback_answer(verdict="ótimo"))) is None
    assert parse_feedback(json.dumps(drill_feedback_answer(fixes=[]))) is None
    assert parse_feedback(json.dumps(drill_feedback_answer(nextTry=""))) is None


def test_a_drill_question_is_read_and_an_empty_one_is_not() -> None:
    question = parse_drill_question(json.dumps(DRILL_QUESTION_ANSWER))
    assert question is not None
    assert question.who == "Pedagogo"
    assert parse_drill_question(json.dumps({"who": "Pedagogo", "question": ""})) is None
    assert parse_drill_question("sem json") is None

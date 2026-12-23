"""Pins the panel's wording against the legacy page, and the full prompts against a reviewed snapshot."""

import json
import re
from pathlib import Path

from api.core.config import REPO_ROOT
from api.modules.panel.prompts import texts
from api.modules.panel.prompts.builders import evaluation_prompt, plan_review_prompt, questions_prompt
from api.modules.panel.prompts.context import lesson_context
from api.modules.panel.schemas import (
    EvaluationRequest,
    LessonContext,
    Plan,
    QuestionAnswer,
    QuestionsRequest,
)
from tests.factories import evaluation_body, lesson
from tests.golden.snapshots import snapshots

LEGACY = REPO_ROOT / "legacy" / "src" / "template.html"
GOLDEN = Path(__file__).parent / "golden_prompts"
LITERAL = re.compile(r'"((?:[^"\\\n]|\\.)*)"|\'((?:[^\'\\\n]|\\.)*)\'')


def _legacy_literals() -> set[str]:
    """Every string literal of the legacy page's script, decoded the way JavaScript reads it."""
    script = LEGACY.read_text(encoding="utf-8")
    script = script[script.index("<script>\n(function(){") :]
    values: set[str] = set()
    for match in LITERAL.finditer(script):
        if match.group(1) is not None:
            values.add(json.loads('"' + match.group(1) + '"'))
        else:
            values.add(match.group(2))
    return values


def test_every_prompt_constant_is_a_literal_of_the_legacy_page() -> None:
    legacy = _legacy_literals()
    constants = {name: value for name, value in vars(texts).items() if name.isupper()}
    assert len(constants) == 11
    for name, value in constants.items():
        assert value in legacy, f"{name} is not verbatim from legacy/src/template.html"


def test_lesson_context_matches_the_legacy_ctx_without_series_line() -> None:
    body = LessonContext(
        subject="Língua Inglesa",
        theme="  Daily routines  ",
        cut="",
        plan=Plan(
            objectives="  Talk about routines  ", content="", methodology="m", assessment="a", references=""
        ),
    )
    assert lesson_context(body) == (
        "DISCIPLINA: Língua Inglesa\n"
        "TEMA SORTEADO (tema): Daily routines\n"
        "RECORTE ESCOLHIDO: (não informado)\n"
        "\n"
        "PLANO DE AULA\n"
        "Objetivos: Talk about routines\n"
        "Conteúdo programático: (vazio)\n"
        "Metodologia e recursos: m\n"
        "Avaliação: a\n"
        "Indicações bibliográficas: (vazio)"
    )
    assert "TURMA" not in plan_review_prompt(body)


def test_plan_review_prompt_snapshot() -> None:
    prompt = plan_review_prompt(LessonContext.model_validate(lesson()))
    assert prompt == (GOLDEN / "plan_review.txt").read_text(encoding="utf-8")


def test_questions_prompt_keeps_only_the_last_30000_characters() -> None:
    body = QuestionsRequest.model_validate({**lesson(), "transcript": "a" * 30_000 + "FIM"})
    prompt = questions_prompt(body)
    assert "FIM" in prompt
    assert "a" * 30_000 not in prompt
    assert prompt.endswith('{"quem":"Professor da área 2","pergunta":"..."}]')


def test_evaluation_prompt_snapshot_and_order() -> None:
    prompt = evaluation_prompt(EvaluationRequest.model_validate(evaluation_body()))
    assert prompt == (GOLDEN / "evaluation.txt").read_text(encoding="utf-8")
    assert "TURMA" not in prompt
    order = [
        prompt.index(part) for part in ("CALIBRAÇÃO", "DISCIPLINA:", "DURAÇÃO DA AULA", "TRANSCRIÇÃO (marcas")
    ]
    assert order == sorted(order)


def test_evaluation_prompt_keeps_only_the_last_60000_characters() -> None:
    prompt = evaluation_prompt(
        EvaluationRequest.model_validate(evaluation_body(transcript="x" * 70_000 + "FIM"))
    )
    assert "x" * 59_997 + "FIM" in prompt
    assert "x" * 59_998 + "FIM" not in prompt


def test_evaluation_prompt_wording_for_timeless_and_overrun_lessons() -> None:
    body = EvaluationRequest.model_validate(evaluation_body(durationSec=0, metrics={"words": 5, "wpm": None}))
    prompt = evaluation_prompt(body)
    assert "DURAÇÃO DA AULA: não cronometrada\nPALAVRAS: 5\nVÍCIOS DE LINGUAGEM CONTADOS: nenhum" in prompt
    assert "(não feita)" not in prompt  # questions were given, only one has no answer
    assert "Resposta: (sem resposta)" in prompt
    over = EvaluationRequest.model_validate(evaluation_body(durationSec=1200, questions=[]))
    over_prompt = evaluation_prompt(over)
    assert "DURAÇÃO DA AULA: 20:00 (limite 20:00; ESTOUROU e foi interrompida)" in over_prompt
    assert "ARGUIÇÃO:\n(não feita)" in over_prompt


def test_question_answers_are_listed_in_order() -> None:
    body = EvaluationRequest.model_validate(
        evaluation_body(
            questions=[
                QuestionAnswer(who="Pedagogo", question="Q1", answer="A1"),
                QuestionAnswer(who="Professor da área 2", question="Q2", answer=""),
            ]
        )
    )
    assert (
        "ARGUIÇÃO:\n1. Pedagogo: Q1\n   Resposta: A1\n2. Professor da área 2: Q2\n   Resposta: (sem resposta)"
        in (evaluation_prompt(body))
    )


def test_every_pinned_prompt_matches_its_reviewed_snapshot() -> None:
    for name, build in snapshots().items():
        assert build() == (GOLDEN / name).read_text(encoding="utf-8"), (
            f"{name} changed: review, then golden-update"
        )

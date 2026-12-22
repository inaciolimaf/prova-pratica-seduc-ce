"""The lesson as the legacy page wrote it for the model (`ctx()`): same lines, same order.

There is no series (`TURMA`) line any more: the edital names no school grade for the lesson.
"""

from api.modules.panel.schemas import LessonContext

NOT_INFORMED = "(não informado)"
EMPTY = "(vazio)"


def lesson_context(lesson: LessonContext) -> str:
    plan = lesson.plan
    return (
        f"DISCIPLINA: {lesson.subject}\n"
        f"TEMA SORTEADO ({lesson.theme_label or 'tema'}): {lesson.theme}\n"
        f"RECORTE ESCOLHIDO: {lesson.cut or NOT_INFORMED}\n"
        "\n"
        "PLANO DE AULA\n"
        f"Objetivos: {plan.objectives or EMPTY}\n"
        f"Conteúdo programático: {plan.content or EMPTY}\n"
        f"Metodologia e recursos: {plan.methodology or EMPTY}\n"
        f"Avaliação: {plan.assessment or EMPTY}\n"
        f"Indicações bibliográficas: {plan.references or EMPTY}"
    )

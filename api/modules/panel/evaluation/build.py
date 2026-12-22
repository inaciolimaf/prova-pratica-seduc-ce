"""Maps the model's answer to the API's evaluation: clamps the grades and computes the final score."""

from api.modules.panel.evaluation.answer import ModelEvaluation, ModelGrade
from api.modules.panel.evaluation.score import (
    ASPECTS,
    ELIMINATION_SCORE,
    PEDAGOGICAL_MAX,
    SPECIFIC_MAX,
    clamp_grade,
    round2,
)
from api.modules.panel.schemas import EvaluationDto, GradeDto, ImprovementDto, StructureDto

STRENGTHS_SHOWN = 5
IMPROVEMENTS_SHOWN = 6


def to_evaluation(model: ModelEvaluation) -> EvaluationDto:
    pedagogical = _grades(model.pedagogica, PEDAGOGICAL_MAX)
    specific1 = _grades(model.especifica1, SPECIFIC_MAX)
    specific2 = _grades(model.especifica2, SPECIFIC_MAX)
    pedagogical_total = _total(pedagogical)
    specific_total = _specific_total(specific1, specific2)
    score = round2(pedagogical_total + specific_total)
    return EvaluationDto(
        off_topic=model.fora_do_tema,
        elimination_alert=model.alerta_eliminacao,
        eliminated=model.fora_do_tema or score < ELIMINATION_SCORE,
        pedagogical=pedagogical,
        specific1=specific1,
        specific2=specific2,
        pedagogical_total=pedagogical_total,
        specific_total=specific_total,
        score=score,
        structure=_structure(model),
        time=model.tempo,
        board=model.quadro,
        questioning=model.arguicao,
        strengths=model.pontos_fortes[:STRENGTHS_SHOWN],
        improvements=[
            ImprovementDto(problem=item.problema, fix=item.como_corrigir)
            for item in model.melhorias[:IMPROVEMENTS_SHOWN]
        ],
        next_rehearsal=model.proximo_ensaio,
        summary=model.resumo,
    )


def _specific_total(specific1: list[GradeDto], specific2: list[GradeDto]) -> float:
    # Without a second examiner's grades the first one stands in, as the legacy page did.
    first = _total(specific1)
    second = _total(specific2) if specific2 else first
    return round2((first + second) / 2)


def _structure(model: ModelEvaluation) -> StructureDto:
    return StructureDto(
        introduction=model.estrutura.introducao,
        development=model.estrutura.desenvolvimento,
        conclusion=model.estrutura.conclusao,
    )


def _grades(items: list[ModelGrade], maximum: float) -> list[GradeDto]:
    return [
        GradeDto(aspect=item.aspecto, grade=clamp_grade(item.nota, maximum), comment=item.comentario)
        for item in items[:ASPECTS]
    ]


def _total(grades: list[GradeDto]) -> float:
    return round2(sum(grade.grade for grade in grades))

"""The grading answer, in the legacy Portuguese keys. Only what the score and the page need is read."""

from pydantic import BaseModel, ConfigDict, Field, ValidationError, model_validator

from api.modules.panel.calls.json_answer import ModelFlag, ModelText, find_json
from api.modules.panel.evaluation.score import ASPECTS


class ModelGrade(BaseModel):
    model_config = ConfigDict(extra="ignore")

    aspecto: ModelText = ""
    #: A number, or text with a decimal comma ("1,2"): `score.as_number` reads both.
    nota: object = 0
    comentario: ModelText = ""


class ModelStructure(BaseModel):
    model_config = ConfigDict(extra="ignore")

    introducao: ModelText = ""
    desenvolvimento: ModelText = ""
    conclusao: ModelText = ""


class ModelImprovement(BaseModel):
    model_config = ConfigDict(extra="ignore")

    problema: ModelText = ""
    como_corrigir: ModelText = ""


class ModelEvaluation(BaseModel):
    model_config = ConfigDict(extra="ignore")

    fora_do_tema: ModelFlag = False
    alerta_eliminacao: ModelText = ""
    #: The rubric has five aspects per examiner; an answer with fewer is invalid, not a zero grade.
    pedagogica: list[ModelGrade] = Field(min_length=ASPECTS)
    especifica1: list[ModelGrade] = Field(min_length=ASPECTS)
    especifica2: list[ModelGrade] = Field(default_factory=list)
    estrutura: ModelStructure = Field(default_factory=ModelStructure)
    tempo: ModelText = ""
    quadro: ModelText = ""
    arguicao: ModelText = ""
    pontos_fortes: list[ModelText] = Field(default_factory=list)
    melhorias: list[ModelImprovement] = Field(default_factory=list)
    proximo_ensaio: ModelText = ""
    resumo: ModelText = ""

    @model_validator(mode="after")
    def _second_examiner_is_whole(self) -> "ModelEvaluation":
        # Without a second examiner the first one stands in (`build.py`); a partial one is invalid.
        if self.especifica2 and len(self.especifica2) < ASPECTS:
            raise ValueError(f"especifica2 needs {ASPECTS} aspects, got {len(self.especifica2)}")
        return self


def parse_evaluation(text: str) -> ModelEvaluation | None:
    raw = find_json(text, dict)
    if raw is None:
        return None
    try:
        return ModelEvaluation.model_validate(raw)
    except ValidationError:
        return None

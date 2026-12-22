"""The grading answer, in the legacy Portuguese keys. Only what the score and the page need is read."""

from pydantic import BaseModel, ConfigDict, Field, ValidationError

from api.modules.panel.calls.json_answer import ModelText, find_json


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

    fora_do_tema: bool = False
    alerta_eliminacao: ModelText = ""
    pedagogica: list[ModelGrade]
    especifica1: list[ModelGrade]
    especifica2: list[ModelGrade] = Field(default_factory=list)
    estrutura: ModelStructure = Field(default_factory=ModelStructure)
    tempo: ModelText = ""
    quadro: ModelText = ""
    arguicao: ModelText = ""
    pontos_fortes: list[ModelText] = Field(default_factory=list)
    melhorias: list[ModelImprovement] = Field(default_factory=list)
    proximo_ensaio: ModelText = ""
    resumo: ModelText = ""


def parse_evaluation(text: str) -> ModelEvaluation | None:
    raw = find_json(text, dict)
    if raw is None:
        return None
    try:
        return ModelEvaluation.model_validate(raw)
    except ValidationError:
        return None

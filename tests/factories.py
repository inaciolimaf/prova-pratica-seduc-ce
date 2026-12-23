"""Request bodies as the frontend sends them (camelCase), shared by the tests."""

from typing import Any

PLAN = {
    "objectives": "Identificar frações equivalentes. Representar frações no quadro.",
    "content": "Frações equivalentes: multiplicação e divisão do numerador e do denominador.",
    "methodology": "Exposição dialogada com o quadro branco e exercícios em duplas.",
    "assessment": "Três exercícios no quadro ao final da aula.",
    "references": "DANTE, Luiz Roberto. Matemática: contexto e aplicações. São Paulo: Ática, 2016.",
}


def lesson(**overrides: Any) -> dict[str, Any]:
    body: dict[str, Any] = {
        "subject": "Matemática",
        "themeLabel": "Tema 1 (2018)",
        "theme": "Frações equivalentes",
        "cut": "Frações equivalentes com quadro e exercícios",
        "plan": dict(PLAN),
    }
    body.update(overrides)
    return body


def evaluation_body(**overrides: Any) -> dict[str, Any]:
    body = lesson(
        transcript="Boa tarde. Hoje vamos falar de frações equivalentes. " * 16,
        durationSec=1100,
        metrics={"words": 240, "wpm": 130, "fillers": [["né", 3], ["tipo", 2]]},
        questions=[
            {"who": "Pedagogo", "question": "Como avaliar?", "answer": "Com exercícios."},
            {"who": "Professor da área 1", "question": "Por que multiplicar?", "answer": ""},
        ],
    )
    body.update(overrides)
    return body


#: A topic of Matemática, 2018 list, first theme (`data/themes-and-syllabus.json`).
TOPIC = {"subject": "Matemática", "kind": "t2018", "index": 0}
TOPIC_PATH = "/api/topics/Matemática/t2018/0"


def guide_answer(**overrides: Any) -> dict[str, Any]:
    """A study guide as the model answers it: references by id, one of them made up on purpose."""
    answer: dict[str, Any] = {
        "essentials": [f"Parágrafo {n} sobre frações equivalentes." for n in range(3)],
        "keyConcepts": [{"term": f"termo {n}", "meaning": "significado simples"} for n in range(4)],
        "everydayExample": "Meia pizza é igual a duas quartas partes da mesma pizza.",
        "commonMistakes": [f"erro comum {n}" for n in range(3)],
        "likelyQuestions": [{"question": f"pergunta {n}?", "answer": "resposta curta"} for n in range(3)],
        "referenceIds": ["iezzi-fundamentos", "inventada-por-acidente", "bncc"],
    }
    answer.update(overrides)
    return answer


def lesson_answer(**overrides: Any) -> dict[str, Any]:
    """A model lesson as the model answers it: the 0-20 script, the references by id."""
    answer: dict[str, Any] = {
        "cut": "Frações equivalentes com quadro e três exercícios",
        "plan": {
            "objectives": "Identificar frações equivalentes.",
            "content": "Frações equivalentes.",
            "methodology": "Exposição dialogada.",
            "assessment": "Três exercícios no quadro.",
        },
        "referenceIds": ["lima-matematica-em"],
        "script": [
            {"fromMin": 0, "toMin": 2, "phase": "abertura", "say": "Bom dia.", "board": "Título"},
            {"fromMin": 2, "toMin": 6, "phase": "introdução", "say": "Hoje...", "board": "Ideia"},
            {"fromMin": 6, "toMin": 15, "phase": "desenvolvimento", "say": "Veja...", "board": "Exemplo"},
            {"fromMin": 15, "toMin": 18, "phase": "atividade", "say": "Faça...", "board": "Exercícios"},
            {"fromMin": 18, "toMin": 20, "phase": "síntese", "say": "Então...", "board": "Resumo"},
        ],
        "board": {"left": "Definição", "center": "Exemplo", "right": "Exercícios"},
        "whyItWorks": ["Atende ao domínio do conteúdo.", "Atende à metodologia."],
    }
    answer.update(overrides)
    return answer


def plan_step_answer(**overrides: Any) -> dict[str, Any]:
    answer: dict[str, Any] = {
        "suggestion": "Frações equivalentes em 20 minutos.",
        "tips": ["Escolha um tema pequeno.", "Cabe no tempo."],
        "options": ["Outra opção."],
        "referenceIds": [],
    }
    answer.update(overrides)
    return answer


def drill_feedback_answer(**overrides: Any) -> dict[str, Any]:
    answer: dict[str, Any] = {
        "verdict": "quase",
        "strengths": ["Voz clara."],
        "fixes": [{"problem": "Faltou o exemplo.", "how": "Por exemplo, meia pizza."}],
        "nextTry": "Diga o exemplo logo no início.",
    }
    answer.update(overrides)
    return answer


DRILL_QUESTION_ANSWER = {"who": "Pedagogo", "question": "Como você verifica se a turma aprendeu?"}
#: A transcript of 25 words or more (the drills' minimum).
DRILL_TRANSCRIPT = "Hoje vamos conversar sobre frações equivalentes com exemplos simples da sala de aula " * 2

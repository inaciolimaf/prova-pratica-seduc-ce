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

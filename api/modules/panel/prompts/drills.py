"""Prompts of the drills (`/treinos`). New product text, written for a beginner; the rubric and the rules are
reused from `texts.py`. Not in `texts.py`: that file is pinned to the legacy page by the golden tests."""

from api.modules.panel.prompts.context import lesson_context
from api.modules.panel.prompts.texts import BAREMA, RULES
from api.modules.panel.schemas import DrillFeedbackRequest, LessonContext

#: The length of each drill in seconds (the countdown of the screen).
DRILL_LIMITS_SEC = {"intro": 180, "concept": 300, "closing": 180, "answer": 120}
DRILL_TITLES = {
    "intro": "a introdução da aula (3 minutos): como começa, o que apresenta e por que o tema importa",
    "concept": "a explicação de um conceito (5 minutos): definir, dar um exemplo e checar se ficou claro",
    "closing": "o fechamento da aula (3 minutos): a síntese do que foi visto e a conexão com o próximo passo",
    "answer": "a resposta a uma pergunta da banca (2 minutos): responder direto, com um exemplo",
}

DRILL_FEEDBACK_TASK = """
Você é um professor experiente treinando uma pessoa que nunca deu aula. Ela fez um treino curto (uma parte
da aula) e você vai dar um retorno claro, em português do Brasil, com frases curtas e palavras simples.

TREINO: {title}
DURAÇÃO: {duration} (limite {limit})
PERGUNTA DA BANCA (só no treino de resposta): {question}

O QUE A PESSOA DISSE (transcrição automática):
{transcript}

Você só tem o texto da fala. Não comente postura, gestos, olhar, contato visual, tom ou volume de voz:
isso você não vê nem ouve. Elogie e corrija só o que está nas palavras ditas.

Responda somente com um objeto JSON, sem texto antes ou depois, com estas chaves:
- "verdict": "bom" (pronto para a banca), "quase" (falta pouco) ou "refazer" (precisa começar de novo);
- "strengths": de 1 a 3 pontos fortes, em frases curtas;
- "fixes": de 1 a 3 objetos {{"problem": o que falta, "how": frase pronta para dizer no lugar}};
- "nextTry": uma instrução curta para o próximo treino.
"""

DRILL_QUESTION_TASK = """
Você faz parte da banca (pedagogo ou professor da área) de um concurso de professores da SEDUC-CE. Faça UMA
pergunta de arguição sobre o que a pessoa vai ensinar, em português do Brasil, com frases curtas, como se
fosse dita numa sala. A pergunta deve caber no tema e no plano acima.

Responda somente com um objeto JSON, sem texto antes ou depois, com estas chaves:
- "who": quem pergunta: "Pedagogo", "Professor da área 1" ou "Professor da área 2";
- "question": a pergunta, em uma frase.
"""


def drill_feedback_prompt(body: DrillFeedbackRequest) -> str:
    return (
        RULES
        + "\n\n"
        + BAREMA
        + "\n\n"
        + lesson_context(body.context)
        + DRILL_FEEDBACK_TASK.format(
            title=DRILL_TITLES[body.drill],
            duration=_clock(body.duration_sec) if body.duration_sec else "não medida",
            limit=_clock(DRILL_LIMITS_SEC[body.drill]),
            question=body.question or "(não se aplica)",
            transcript=body.transcript,
        )
    )


def drill_question_prompt(lesson: LessonContext) -> str:
    return RULES + "\n\n" + lesson_context(lesson) + DRILL_QUESTION_TASK


def _clock(seconds: int) -> str:
    return f"{seconds // 60:02d}:{seconds % 60:02d}"

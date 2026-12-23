"""The coach's prompt (product text in pt-BR): a patient coach, one field of the plan at a time."""

from api.modules.catalog import ReferenceDto
from api.modules.coach.schemas import PlanStep
from api.modules.panel import LessonContext, lesson_context

STEP_TEXT: dict[str, str] = {
    "cut": "o RECORTE: a parte do tema que cabe em 20 minutos. Diga o que entra e o que fica de fora.",
    "objectives": (
        "os OBJETIVOS: o que a turma vai conseguir fazer ao fim da aula, com verbos observáveis "
        "(identificar, explicar, comparar, resolver, classificar)."
    ),
    "content": "o CONTEÚDO PROGRAMÁTICO: o que será ensinado, em tópicos curtos que caibam em 20 minutos.",
    "methodology": (
        "a METODOLOGIA E RECURSOS: como a aula vai acontecer (exposição, quadro, exercícios em duplas) "
        "e o que será usado."
    ),
    "assessment": (
        "a AVALIAÇÃO: como você vai saber se a turma aprendeu (por exemplo, três exercícios no quadro "
        "ao final da aula)."
    ),
    "references": (
        "as INDICAÇÕES BIBLIOGRÁFICAS: livros e documentos que sustentam a aula. Escolha só entre "
        "as referências permitidas abaixo."
    ),
}

_TASK = """
Você é um coach paciente para uma pessoa que nunca deu aula. Ela está montando o plano de aula e precisa de
ajuda com UM campo: {step_text}

O QUE ELA JÁ ESCREVEU NESTE CAMPO: {notes}

Regras: frases curtas e palavras simples; tudo precisa caber em 20 minutos e no tema sorteado; a sugestão é
texto simples, sem markdown.

Responda somente com um objeto JSON, sem texto antes ou depois, com estas chaves:
- "suggestion": a sugestão do campo, pronta para copiar;
- "tips": de 2 a 3 frases curtas explicando por que a sugestão funciona;
- "options": de 0 a 3 alternativas, cada uma um texto pronto para copiar;
- "referenceIds": só no campo de referências, de 1 a 3 ids da lista permitida; nos outros campos, [].
"""


def reference_lines(allowed: tuple[ReferenceDto, ...]) -> str:
    return "\n".join(f"- {item.id}: {item.citation}" for item in allowed)


def plan_step_prompt(
    lesson: LessonContext, step: PlanStep, notes: str, allowed: tuple[ReferenceDto, ...]
) -> str:
    task = _TASK.format(step_text=STEP_TEXT[step], notes=notes or "(nada ainda)")
    if step == "references":
        task += "\nREFERÊNCIAS PERMITIDAS (use só estes ids, copiados como estão):\n" + reference_lines(
            allowed
        )
    return lesson_context(lesson) + "\n" + task

"""Prompts of the study module (product text in pt-BR, written for someone who has never taught).

`GUIDE_VERSION` and `LESSON_VERSION` are part of the cache key: changing a prompt changes the version, so the
answers made with the old prompt are not found and are generated again.
"""

from api.modules.catalog import ReferenceDto, TopicDto

GUIDE_VERSION = "guide-v1"
LESSON_VERSION = "model-lesson-v2"

_CONTEXT = """Você prepara uma pessoa que nunca deu aula. Ela vai dar uma aula de 20 minutos sobre o tema
abaixo para uma banca do concurso de professores da SEDUC-CE (CEV/UECE), em 48 horas. Escreva em português
do Brasil, com palavras simples e frases curtas. Se a disciplina for língua estrangeira (Inglês ou
Espanhol), explique em português e mantenha os termos-chave na língua estudada.

DISCIPLINA: {subject}
TEMA: {text}

REFERÊNCIAS PERMITIDAS (use só estes ids, copiados como estão):
{references}
"""

_GUIDE_TASK = """
Responda somente com um objeto JSON, sem texto antes ou depois, com estas chaves:
- "essentials": de 3 a 6 parágrafos curtos com o essencial do tema;
- "keyConcepts": de 4 a 8 objetos {"term": termo, "meaning": explicação curta};
- "everydayExample": um exemplo do dia a dia (use situações do cotidiano ou do Ceará, quando couber);
- "commonMistakes": de 3 a 5 erros comuns de quem dá esta aula pela primeira vez;
- "likelyQuestions": exatamente 3 objetos {"question": pergunta da banca, "answer": resposta curta};
- "referenceIds": de 1 a 3 ids da lista de referências permitidas.
"""

_LESSON_TASK = """
Monte uma aula modelo de 20 minutos sobre o tema acima. Primeiro faça um RECORTE: escolha UMA parte pequena
do tema, que dê para explicar com calma em 20 minutos (por exemplo, um único conceito com um exemplo). Não
tente cobrir o tema inteiro: a banca aceita o recorte, desde que a aula tenha introdução, desenvolvimento e
conclusão. Toda a aula trata só do recorte. Na fase "atividade" a turma faz algo (responde uma questão,
resolve um exemplo, compara casos); conteúdo novo não entra nessa fase. Cada parte tem uma fala (o que a
pessoa diz em voz alta) e o que ela escreve no quadro. Responda somente com um objeto JSON, sem texto antes
ou depois, com estas chaves:
- "cut": o recorte escolhido, em uma frase curta;
- "plan": objeto com "objectives" (verbos observáveis: identificar, explicar, comparar, resolver,
  classificar), "content", "methodology" e "assessment" (textos curtos);
- "referenceIds": de 1 a 3 ids da lista de referências permitidas;
- "script": lista de partes que cubram de 0 a 20 minutos, sem buracos e sem sobreposição. Cada parte é
  {"fromMin": minuto inicial inteiro, "toMin": minuto final inteiro, "phase": uma de "abertura", "introdução",
  "desenvolvimento", "atividade" ou "síntese", "say": a fala, "board": o que escrever no quadro}. A primeira
  parte começa no minuto 0 e a última termina no minuto 20;
- "board": objeto com "left", "center" e "right": como fica o quadro, de cada lado, ao final da aula;
- "whyItWorks": de 2 a 4 frases dizendo quais itens do barema cada escolha atende.
"""


def reference_lines(allowed: tuple[ReferenceDto, ...]) -> str:
    return "\n".join(f"- {item.id}: {item.citation}" for item in allowed)


def _context(topic: TopicDto, allowed: tuple[ReferenceDto, ...]) -> str:
    return _CONTEXT.format(subject=topic.subject, text=topic.text, references=reference_lines(allowed))


def guide_prompt(topic: TopicDto, allowed: tuple[ReferenceDto, ...]) -> str:
    return _context(topic, allowed) + _GUIDE_TASK


def lesson_prompt(topic: TopicDto, allowed: tuple[ReferenceDto, ...]) -> str:
    return _context(topic, allowed) + _LESSON_TASK

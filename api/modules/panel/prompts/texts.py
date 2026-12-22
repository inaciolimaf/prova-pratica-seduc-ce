"""The prompt texts of the examining panel, copied verbatim from the legacy page (Portuguese).

These strings are product content sent to the model: the wording is the product. Do not reword them
here; a golden test pins them against `legacy/src/template.html`. Generated once from the legacy script.
"""

RULES = (
    "Contexto: Prova Prática (Aula) do concurso para Professor da SEDUC-CE, banca CEV/UECE. "
    "Aula de 20 minutos (o tempo inclui arrumar o material) + 5 minutos de arguição. Recurso "
    "permitido: só quadro branco e pincel; proibido multimídia. A banca tem 1 pedagogo e 2 "
    "professores da disciplina. A candidata não tem experiência em sala. Se a disciplina for "
    "Língua Inglesa ou Espanhola, plano e aula devem ser no idioma."
)
BAREMA = (
    "BAREMA (Edital 033/2018, mesma banca):\n"
    "AVALIAÇÃO PEDAGÓGICA (pedagogo), cada aspecto de 0 a 1,5:\n"
    " a) plano de aula com os requisitos, claro e coerente quanto aos objetivos e ao "
    "conteúdo; linguagem adequada\n"
    " b) conteúdo apresentado de modo claro, sugestivo e interessante, destacando a "
    "importância do tema e favorecendo motivação/participação dos alunos/banca\n"
    " c) metodologia e recursos didáticos que promovem interesse e participação; atividades "
    "distribuídas adequadamente no tempo\n"
    " d) posturas, gestos, linguagem correta e clara, voz adequada\n"
    " e) avaliação da aprendizagem compatível com a aula, dando condições de os alunos "
    "demonstrarem o que aprenderam e reforçando os pontos principais\n"
    "AVALIAÇÃO ESPECÍFICA (cada um dos 2 professores da área), cada aspecto de 0 a 3,5:\n"
    " a) plano de aula com os requisitos, claro e coerente quanto aos objetivos frente ao "
    "conteúdo\n"
    " b) segurança, domínio, conhecimento e atualização; enfatiza os principais elementos do "
    "tema\n"
    " c) fundamentos teóricos, conceitos e informações atualizadas; termos técnicos usados "
    "corretamente\n"
    " d) aprofundamento adequado à disciplina, explanação lógica que facilita o entendimento\n"
    " e) exemplos de aplicações práticas e/ou teóricas, função e importância do tema, e "
    "indicação de referências bibliográficas\n"
    "Nota final (0 a 25) = soma pedagógica + média das duas específicas. Mínimo 12,5. "
    "Eliminação: aula ou plano incompatível com o tema sorteado; sem plano."
)
PLAN_REVIEW_TASK = (
    "\n\n"
    "Tarefa: você é o pedagogo e os dois professores da banca lendo SÓ o plano, antes da "
    "aula. Em português do Brasil, texto simples sem markdown, no máximo 220 palavras:\n"
    "1. O plano é compatível com o tema sorteado? (sim/não e por quê)\n"
    "2. O recorte cabe em 20 minutos?\n"
    "3. Três correções concretas, cada uma com a frase reescrita pronta para colar no plano "
    "(objetivos com verbos observáveis, avaliação compatível, referência bibliográfica real e "
    "adequada ao Ensino Médio).\n"
    "4. Uma sugestão de como dividir o quadro branco em três áreas para este tema."
)
QUESTIONS_CONTEXT_HEADER = "\n\nTRANSCRIÇÃO DA AULA:\n"
QUESTIONS_TASK = (
    "\n\n"
    "Tarefa: você é a banca no momento da arguição (5 minutos). Faça exatamente 3 perguntas "
    "curtas (até 30 palavras cada), como uma banca real faria: uma do pedagogo sobre escolha "
    "metodológica, avaliação ou adaptação para alunos com dificuldade; duas dos professores "
    "da área sobre um ponto do conteúdo que ficou vago, impreciso ou que pede aprofundamento. "
    "Pergunte no idioma da aula. Responda só com JSON: "
    '[{"quem":"Pedagogo","pergunta":"..."},{"quem":"Professor da área '
    '1","pergunta":"..."},{"quem":"Professor da área 2","pergunta":"..."}]'
)
CALIBRATION = (
    "\n\n"
    "CALIBRAÇÃO: em 2018, 3.966 candidatos tiveram mediana 21,3/25 (média pedagógica 6,2/7,5; "
    "específica 14,0/17,5) e só 5% ficaram abaixo de 12,5. Uma aula boa e completa fica perto "
    "de 21. Seja exigente e justo como a banca real: não infle a nota, e penalize de verdade "
    "o que faltar (sem introdução, sem conclusão, sem avaliação, sem referência, erro "
    "conceitual, aula que estourou o tempo).\n"
)
LIMITS = (
    "LIMITES DO QUE VOCÊ RECEBE: só a transcrição automática da fala (pode ter erros de "
    "reconhecimento; não penalize palavras claramente trocadas pelo reconhecedor) e, se "
    "houver, foto do quadro. Postura, gestos e voz (pedagógica d) você não vê: avalie pela "
    "clareza e correção da linguagem e diga no comentário que é estimativa.\n\n"
)
EVALUATION_TRANSCRIPT_HEADER = "\n\nTRANSCRIÇÃO (marcas [mm:ss] = tempo decorrido):\n"
ARGUMENT_HEADER = "\n\nARGUIÇÃO:\n"
EVALUATION_FORMAT_HEADER = (
    "\n\n"
    "Responda só com JSON neste formato (comentários em português, curtos e específicos, "
    "citando trechos da aula):\n"
)
EVALUATION_FORMAT = (
    '{"fora_do_tema":false,"alerta_eliminacao":"","pedagogica":[{"aspecto":"a","nota":1.2,"co'
    'mentario":"..."},{"aspecto":"b",...},{"aspecto":"c",...},{"aspecto":"d",...},{"aspecto":'
    '"e",...}],"especifica1":[5 itens a-e, nota 0-3.5],"especifica2":[5 itens a-e, nota '
    "0-3.5, um examinador um pouco mais "
    'rigoroso],"estrutura":{"introducao":"presente/fraca/ausente","desenvolvimento":"...","co'
    'nclusao":"..."},"tempo":"comentário sobre o uso dos 20 minutos","quadro":"comentário '
    'sobre o quadro (ou o que deveria ter escrito)","arguicao":"como foi nas '
    'respostas","pontos_fortes":["..."],"melhorias":[{"problema":"...","como_corrigir":"o que '
    'dizer ou fazer, com uma frase pronta"}],"proximo_ensaio":"uma única coisa para focar no '
    'próximo ensaio","resumo":"2 frases"}'
)

/** Short mini-lessons for someone who has never taught. Static product text: no model here. */
export interface MiniLesson {
  title: string;
  intro: string;
  items?: { term: string; text: string }[];
  paragraphs?: string[];
}

export const MINI_LESSONS: MiniLesson[] = [
  {
    title: "O que é um plano de aula",
    intro: "O plano tem cinco partes. Cada uma com um exemplo do que escrever.",
    items: [
      {
        term: "Objetivos",
        text: "O que o aluno vai conseguir fazer no fim. Ex.: identificar o narrador de um conto.",
      },
      {
        term: "Conteúdo",
        text: "O assunto do seu recorte. Ex.: tipos de narrador, em primeira e terceira pessoa.",
      },
      {
        term: "Metodologia e recursos",
        text: "Como você vai ensinar e com o quê. Ex.: ler um trecho no quadro e fazer perguntas à turma.",
      },
      {
        term: "Avaliação",
        text: "Como você sabe que aprenderam. Ex.: três perguntas orais no fim da aula.",
      },
      {
        term: "Indicações bibliográficas",
        text: "Onde você se apoiou. Ex.: um livro didático ou um autor conhecido da área, com nome completo.",
      },
    ],
  },
  {
    title: "Verbos que se observam",
    intro:
      "Um objetivo precisa ser visto ou ouvido na aula. Use: identificar, explicar, comparar, resolver, classificar. Evite: compreender, conhecer, saber, entender, porque não dá para ver.",
  },
  {
    title: "O quadro em três áreas",
    intro: "Divida o quadro em três partes e use cada uma em um momento da aula.",
    items: [
      { term: "Esquerda", text: "O título e os objetivos, no começo da aula." },
      { term: "Centro", text: "O conceito, o exemplo e o esquema, no desenvolvimento." },
      { term: "Direita", text: "O resumo e a atividade, no fim. Escreva pouco e organizado." },
    ],
  },
  {
    title: "Voz, postura e olhar",
    intro: "A banca avalia como você se comunica, não só o conteúdo.",
    paragraphs: [
      "Fale para o fundo da sala, com voz firme e pausas.",
      "Olhe para os examinadores, um de cada vez, e para a turma imaginária. Ao escrever no quadro, vire só o necessário.",
      "Fique em pé e não fique de costas para a banca por muito tempo.",
    ],
  },
  {
    title: "Como usar os 20 minutos",
    intro: "Uma divisão simples. O roteiro da aula modelo segue a mesma lógica.",
    items: [
      { term: "Abertura, 2 min", text: "Apresente o tema e o objetivo da aula." },
      { term: "Introdução, 3 min", text: "Pergunte o que o aluno já sabe sobre o assunto." },
      { term: "Desenvolvimento, 10 min", text: "Conceito, exemplo e quadro." },
      { term: "Atividade, 3 min", text: "Um exercício rápido, que mostra se entenderam." },
      { term: "Síntese, 2 min", text: "Diga, em uma frase, o que aprenderam hoje." },
    ],
  },
  {
    title: "Como responder à banca",
    intro: "As perguntas são de cinco minutos. Responda com calma.",
    paragraphs: [
      "Ouça a pergunta inteira antes de responder. Se ajudar, repita-a com suas palavras.",
      "Responda em uma ou duas frases e dê um exemplo.",
      "Se não souber, diga com franqueza e mostre como chegaria à resposta: “Não tenho certeza disso, mas penso que…”.",
    ],
  },
];

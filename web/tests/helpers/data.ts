import { freshState } from "../../src/lib/store";
import type { Account, AdminUser } from "../../src/api/accounts-types";
import type {
  CuratedReference,
  DrillFeedback,
  ModelLesson,
  PlanStepSuggestion,
  StudyGuide,
} from "../../src/api/models";
import type { Evaluation, Stats2018Row, Subject } from "../../src/api/models";

/** Two subjects: one with 2018 themes, one with none (AEE-like: only the 2026 syllabus). */
export const SUBJECTS: Subject[] = [
  {
    name: "Língua Portuguesa",
    themes2018: ["Gêneros textuais", "Coesão e coerência"],
    syllabus2026: ["Leitura crítica", "Produção de texto", "Variação linguística"],
  },
  {
    name: "Língua Inglesa",
    themes2018: [],
    syllabus2026: ["Reading comprehension"],
  },
];

export const STATS: Stats2018Row[] = [
  { subject: "Língua Portuguesa", candidates: 3966, eliminatedPct: 5.2, median: 21.3 },
  { subject: "Matemática", candidates: 812, eliminatedPct: 7.4, median: 19.1 },
];

/** An evaluation of 18,5 in the 2018 scale: pedagogical 6,0, specific 12,5 (both examiners). */
export const EVALUATION: Evaluation = {
  score: 18.5,
  offTopic: false,
  eliminated: false,
  eliminationAlert: "",
  pedagogical: ["a", "b", "c", "d", "e"].map((aspect) => ({
    aspect,
    grade: 1.2,
    comment: `Comentário ${aspect}`,
  })),
  specific1: ["a", "b", "c", "d", "e"].map((aspect) => ({
    aspect,
    grade: 2.5,
    comment: `Específica ${aspect}`,
  })),
  specific2: ["a", "b", "c", "d", "e"].map((aspect) => ({
    aspect,
    grade: 2.5,
    comment: `Examinador 2 ${aspect}`,
  })),
  pedagogicalTotal: 6,
  specificTotal: 12.5,
  structure: { introduction: "presente", development: "adequado", conclusion: "presente" },
  time: "Usou 18 minutos.",
  board: "Quadro organizado.",
  questioning: "Respondeu com base teórica.",
  strengths: ["Plano claro"],
  improvements: [{ problem: "Faltou referência.", fix: "Cite um autor em voz alta." }],
  nextRehearsal: "Fechar a aula antes dos 20 minutos.",
  summary: "Aula completa e clara.",
};

/** Spoken words for a transcript of more than 120 words (the evaluation needs them). */
export const LONG_LESSON = Array.from({ length: 130 }, (_, i) => `palavra${i}`).join(" ");

/** The guide of "Gêneros textuais" (2018 theme 1 of Língua Portuguesa), as the API answers it. */
export const STUDY: StudyGuide = {
  topic: { subject: "Língua Portuguesa", kind: "t2018", index: 0, text: "Gêneros textuais" },
  essentials: ["Gênero é uma forma de texto usada num contexto, como receita, notícia ou bilhete."],
  keyConcepts: [
    { term: "Gênero textual", meaning: "Um tipo de texto com função e forma reconhecíveis." },
    { term: "Suporte", meaning: "Onde o texto circula, como jornal ou celular." },
  ],
  everydayExample: "A receita de bolo: tem título, lista de ingredientes e modo de preparo.",
  commonMistakes: ["Confundir gênero com tipo textual.", "Dar a definição sem exemplo."],
  likelyQuestions: [
    { question: "O que é um gênero textual?", answer: "Uma forma de texto ligada a uma função social." },
  ],
  references: [{ id: "marcuschi-2008", citation: "MARCUSCHI, L. A. Gêneros textuais. Parábola, 2008." }],
  generatedAt: "2026-12-23T10:00:00Z",
};

export const LESSON: ModelLesson = {
  topic: { subject: "Língua Portuguesa", kind: "t2018", index: 0, text: "Gêneros textuais" },
  cut: "Só o gênero receita, com um exemplo.",
  plan: {
    objectives: "Identificar as partes de uma receita.",
    content: "Gênero receita: título, ingredientes, modo de preparo.",
    methodology: "Leitura no quadro e perguntas.",
    assessment: "Dizer qual parte falta numa receita.",
    references: "MARCUSCHI, L. A. Gêneros textuais. Parábola, 2008.",
  },
  script: [
    { fromMin: 0, toMin: 2, phase: "abertura", say: "Hoje vamos ler uma receita.", board: "Título da aula" },
    { fromMin: 2, toMin: 20, phase: "desenvolvimento", say: "Vejam as partes.", board: "As três partes" },
  ],
  board: { left: "Objetivos", center: "Partes da receita", right: "Resumo" },
  whyItWorks: ["Usa um exemplo concreto, que a banca valoriza."],
};

export const SUGGESTION: PlanStepSuggestion = {
  suggestion: "Só a 1ª lei de Mendel, com cruzamento de ervilhas.",
  tips: ["Um recorte pequeno cabe nos 20 minutos."],
  options: ["Só a 2ª lei de Mendel."],
};

export const REFERENCES: CuratedReference[] = [
  { id: "marcuschi-2008", citation: "MARCUSCHI, L. A. Gêneros textuais. Parábola, 2008." },
];

export const DRILL_FEEDBACK: DrillFeedback = {
  verdict: "quase",
  strengths: ["A abertura disse o tema com clareza."],
  fixes: [{ problem: "Faltou o objetivo.", how: "Hoje vocês vão identificar as partes de uma receita." }],
  nextTry: "Abra dizendo o objetivo logo no início.",
};

/** A copy as version 1 saved it: no starting checks and no drill results (added after version 1). */
export function version1Copy(): Record<string, unknown> {
  const copy: Record<string, unknown> = { ...freshState() };
  delete copy.startingDone;
  delete copy.drillResults;
  return copy;
}

/** The person signed in by default in the tests: an ordinary user, with no forced password change. */
export const ACCOUNT: Account = {
  id: 2,
  name: "Maria Teste",
  email: "maria@example.com",
  role: "user",
  mustChangePassword: false,
};

export const ADMIN_ACCOUNT: Account = {
  id: 1,
  name: "Inácio Admin",
  email: "admin@example.com",
  role: "admin",
  mustChangePassword: false,
};

/** The users an admin sees: the admin himself, an active user who has signed in, and a deactivated one. */
export const ADMIN_USERS: AdminUser[] = [
  {
    id: 1,
    name: "Inácio Admin",
    email: "admin@example.com",
    role: "admin",
    active: true,
    lastLoginAt: "2026-12-23T10:00:00Z",
    mustChangePassword: false,
  },
  {
    id: 2,
    name: "Maria Teste",
    email: "maria@example.com",
    role: "user",
    active: true,
    lastLoginAt: null,
    mustChangePassword: true,
  },
  {
    id: 3,
    name: "Ana Desligada",
    email: "ana@example.com",
    role: "user",
    active: false,
    lastLoginAt: "2026-12-01T08:30:00Z",
    mustChangePassword: false,
  },
];

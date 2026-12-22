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

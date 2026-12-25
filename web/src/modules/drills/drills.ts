import type { DrillId, Verdict } from "../../api/models";
import { formatDateTime } from "../../lib/formatting";
import type { DrillRecord } from "../../lib/store";

export interface DrillInfo {
  id: DrillId;
  label: string;
  minutes: number;
  goal: string;
}

/** The four drills of "Treinos", with their length in minutes (specs/02-from-zero.md, part 4). */
export const DRILLS: DrillInfo[] = [
  {
    id: "intro",
    label: "Introdução",
    minutes: 3,
    goal: "Abra a aula: apresente o tema, o objetivo e o que o aluno já sabe.",
  },
  {
    id: "concept",
    label: "Explicar um conceito",
    minutes: 5,
    goal: "Explique um conceito do seu recorte, com um exemplo do dia a dia.",
  },
  {
    id: "closing",
    label: "Conclusão",
    minutes: 3,
    goal: "Feche a aula: resuma o que foi aprendido e diga como você verificou.",
  },
  {
    id: "answer",
    label: "Responder a banca",
    minutes: 2,
    goal: "Responda a uma pergunta da banca em até dois minutos. Peça a pergunta antes de começar.",
  },
];

/** The server refuses a shorter answer (422): the screen shows the count so nobody is surprised. */
export const MIN_WORDS_FOR_FEEDBACK = 25;

export const VERDICT_LABEL: Record<Verdict, string> = {
  bom: "Bom",
  quase: "Quase",
  refazer: "Refazer",
};

/** The topic a drill is about: the subject, the theme label and the theme text. */
export interface DrillTopic {
  subject: string;
  label: string;
  text: string;
}

export function drillInfo(id: DrillId): DrillInfo {
  return DRILLS.find((drill) => drill.id === id) ?? (DRILLS[0] as DrillInfo);
}

export function wordCount(text: string): number {
  return text.trim() === "" ? 0 : text.trim().split(/\s+/).length;
}

/** Adds a dictated phrase after the text already there, with one space between them. */
export function appendSpoken(text: string, phrase: string): string {
  return text.trim() === "" ? phrase : `${text.trimEnd()} ${phrase}`;
}

/** Seconds the candidate spoke: the drill length minus what is left on the clock (`null` = not started). */
export function spokenSeconds(limitSec: number, remaining: number | null): number {
  return remaining === null ? 0 : limitSec - remaining;
}

/** "último resultado: Bom (22/12/2026, 14:05)" for the picker; "ainda não treinou." when never done (it follows the minutes). */
export function lastResultText(record: DrillRecord | undefined): string {
  if (!record) return "ainda não treinou.";
  return `último resultado: ${VERDICT_LABEL[record.verdict]} (${formatDateTime(record.when)})`;
}

/** The topics a draw can pick: the 2018 themes, then the 2026 syllabus, each with its label. */
export function drawableTopics(subject: { themes2018: string[]; syllabus2026: string[] }): {
  label: string;
  text: string;
}[] {
  return [
    ...subject.themes2018.map((text, index) => ({ label: `Tema ${index + 1} (2018)`, text })),
    ...subject.syllabus2026.map((text, index) => ({ label: `Tópico ${index + 1} do programa 2026`, text })),
  ];
}

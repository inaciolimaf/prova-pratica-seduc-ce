import type { StartingStepId } from "../../lib/store";

export interface StartingStep {
  id: StartingStepId;
  title: string;
  text: string;
  /** Where the step is done (a screen of the app). */
  to: "/" | "/temas" | "/simulado" | "/treinos";
  linkLabel: string;
}

/** The seven steps of "Primeiros passos", in the order a beginner takes them (specs/02-from-zero.md, part 5). */
export const STARTING_STEPS: StartingStep[] = [
  {
    id: "explain",
    title: "Entenda a prova",
    text: "Leia como a prova é avaliada: 20 minutos de aula, 5 de perguntas, e a nota da banca.",
    to: "/",
    linkLabel: "Ver como funciona",
  },
  {
    id: "choose",
    title: "Escolha sua disciplina e um tema",
    text: "Escolha a disciplina e sorteie um tema, de 2018 ou do programa de 2026.",
    to: "/temas",
    linkLabel: "Escolher um tema",
  },
  {
    id: "study",
    title: "Estude o tema",
    text: "Leia a explicação do tema: o essencial, os conceitos e as perguntas prováveis.",
    to: "/temas",
    linkLabel: "Ir aos temas",
  },
  {
    id: "model",
    title: "Veja uma aula modelo",
    text: "Veja como um recorte do tema vira uma aula de 20 minutos, com roteiro e quadro.",
    to: "/temas",
    linkLabel: "Ver uma aula modelo",
  },
  {
    id: "plan",
    title: "Monte seu plano com ajuda",
    text: "Preencha o plano uma parte por vez, com sugestões. Você escolhe o que fica.",
    to: "/simulado",
    linkLabel: "Montar meu plano",
  },
  {
    id: "drills",
    title: "Treine em pedaços",
    text: "Treine a introdução, a explicação de um conceito, a conclusão e uma resposta, uma parte por vez.",
    to: "/treinos",
    linkLabel: "Ir aos treinos",
  },
  {
    id: "lesson",
    title: "Dê a aula completa",
    text: "Dê a aula inteira, com o relógio de 20 minutos, e receba a nota da banca.",
    to: "/simulado",
    linkLabel: "Dar a aula",
  },
];

/** Adds or removes a check; the order of the saved list is the order of the steps. */
export function setStepDone(done: StartingStepId[], id: StartingStepId, checked: boolean): StartingStepId[] {
  const rest = done.filter((item) => item !== id);
  const next = checked ? [...rest, id] : rest;
  return STARTING_STEPS.map((step) => step.id).filter((stepId) => next.includes(stepId));
}

/** The first step without a check: where the path says to go next (null when all are done). */
export function nextStep(done: StartingStepId[]): StartingStep | null {
  return STARTING_STEPS.find((step) => !done.includes(step.id)) ?? null;
}

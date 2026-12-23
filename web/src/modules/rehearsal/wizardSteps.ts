import type { PlanStepId } from "../../api/models";
import type { PlanFields, RehearsalState } from "../../lib/store";
import type { Patch } from "./useRehearsalSession";

/** One question of the plan wizard: what the field is (a short explanation) and one example of an answer. */
export interface WizardStep {
  id: PlanStepId;
  title: string;
  label: string;
  explanation: string;
  example: string;
}

/** The six questions of "Montar com ajuda", in the order of the plan. `cut` lives on the theme step's field. */
export const WIZARD_STEPS: WizardStep[] = [
  {
    id: "cut",
    title: "Recorte",
    label: "Seu recorte",
    explanation: "A parte do tema que cabe em 20 minutos. O tema inteiro não cabe numa aula só.",
    example: "Só um conceito do tema, explicado com um exemplo do dia a dia.",
  },
  {
    id: "objectives",
    title: "Objetivos",
    label: "Objetivos",
    explanation:
      "O que o aluno vai conseguir fazer no fim da aula. Use verbos que se veem: identificar, explicar, comparar, resolver.",
    example: "Explicar, com um exemplo, o conceito central do recorte.",
  },
  {
    id: "content",
    title: "Conteúdo",
    label: "Conteúdo programático",
    explanation: "O assunto que a aula vai cobrir, dentro do recorte.",
    example: "O conceito central do recorte e os dois ou três pontos que o explicam.",
  },
  {
    id: "methodology",
    title: "Metodologia",
    label: "Metodologia e recursos",
    explanation: "Como você vai ensinar e com o quê: explicação, exemplo, perguntas, quadro.",
    example: "Explicação oral, um exemplo escrito no quadro e duas perguntas para a turma.",
  },
  {
    id: "assessment",
    title: "Avaliação",
    label: "Avaliação",
    explanation: "Como você vai saber, ainda na aula, que eles aprenderam.",
    example: "Peço que a turma repita o conceito com um exemplo diferente do meu.",
  },
  {
    id: "references",
    title: "Indicações",
    label: "Indicações bibliográficas",
    explanation: "Onde você se apoiou. Use fontes reais, com autor, título e editora.",
    example: "Um livro didático da disciplina, com autor, título, editora e ano.",
  },
];

/** The value of a wizard question: the cut, or the plan field with the same name. */
export function wizardValue(state: RehearsalState, id: PlanStepId): string {
  return id === "cut" ? state.cut : state.plan[id];
}

/** The change that writes one wizard answer, into the same field the free form edits. */
export function wizardPatch(id: PlanStepId, text: string): Patch {
  if (id === "cut") return { cut: text };
  return (prev: RehearsalState) => ({ plan: { ...prev.plan, [id]: text } as PlanFields });
}

/**
 * Adds a citation on its own line after the text already written (the references question). A citation already in
 * the text is not added again, so a second click changes nothing.
 */
export function appendLine(text: string, line: string): string {
  const wanted = line.trim();
  if (text.split("\n").some((existing) => existing.trim() === wanted)) return text;
  return text.trim() === "" ? line : `${text.trimEnd()}\n${line}`;
}

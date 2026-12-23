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
    example: "Só a 1ª lei de Mendel, com cruzamento de ervilhas.",
  },
  {
    id: "objectives",
    title: "Objetivos",
    label: "Objetivos",
    explanation:
      "O que o aluno vai conseguir fazer no fim da aula. Use verbos que se veem: identificar, explicar, comparar, resolver.",
    example: "Identificar, num cruzamento, a proporção 3:1 de descendentes.",
  },
  {
    id: "content",
    title: "Conteúdo",
    label: "Conteúdo programático",
    explanation: "O assunto que a aula vai cobrir, dentro do recorte.",
    example: "Primeira lei de Mendel: segregação dos fatores, com o quadro de Punnett.",
  },
  {
    id: "methodology",
    title: "Metodologia",
    label: "Metodologia e recursos",
    explanation: "Como você vai ensinar e com o quê: explicação, exemplo, perguntas, quadro.",
    example: "Explico no quadro com um exemplo, faço duas perguntas à turma e uso o quadro em três áreas.",
  },
  {
    id: "assessment",
    title: "Avaliação",
    label: "Avaliação",
    explanation: "Como você vai saber, ainda na aula, que eles aprenderam.",
    example: "Peço que a turma diga a proporção de um cruzamento de exemplo.",
  },
  {
    id: "references",
    title: "Indicações",
    label: "Indicações bibliográficas",
    explanation: "Onde você se apoiou. Use fontes reais, com autor, título e editora.",
    example: "Um livro didático de Biologia do ensino médio, com autor, título e editora.",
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

/** Adds a citation on its own line after the text already written (the references question). */
export function appendLine(text: string, line: string): string {
  return text.trim() === "" ? line : `${text.trimEnd()}\n${line}`;
}

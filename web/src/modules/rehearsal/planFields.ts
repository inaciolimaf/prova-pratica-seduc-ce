import type { PlanFields } from "../../lib/store";

export interface PlanFieldSpec {
  key: keyof PlanFields;
  label: string;
  hint?: string;
  rows: number;
}

/** The five free-text fields of the lesson plan, in the CEV model's order. */
export const PLAN_FIELDS: PlanFieldSpec[] = [
  {
    key: "objectives",
    label: "Objetivos",
    hint: "Verbos observáveis: identificar, explicar, comparar, resolver.",
    rows: 3,
  },
  { key: "content", label: "Conteúdo programático", rows: 3 },
  { key: "methodology", label: "Metodologia e recursos pedagógicos", rows: 3 },
  { key: "assessment", label: "Avaliação", rows: 2 },
  { key: "references", label: "Indicações bibliográficas", rows: 2 },
];

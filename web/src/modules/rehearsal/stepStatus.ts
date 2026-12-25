import { formatNumber } from "../../lib/formatting";
import type { RehearsalState } from "../../lib/store";
import { summarize } from "./evaluation";
import { PLAN_FIELDS } from "./planFields";
import type { RehearsalStepId } from "./steps";

export interface StepStatus {
  /** The step is finished: its row gets the marker tick. */
  done: boolean;
  /** The written line of the row, in marker: what the candidate has so far. */
  summary: string;
}

/** Each step's tick and written line, read from the saved state (and the lesson clock while it runs). */
export function stepStatuses(state: RehearsalState, running: boolean): Record<RehearsalStepId, StepStatus> {
  const theme = state.theme.trim();
  const filled = PLAN_FIELDS.filter((field) => (state.plan[field.key] ?? "").trim() !== "").length;
  const asked = state.questions.length;
  const answered = state.questions.filter((slot) => slot.answer.trim() !== "").length;
  const evaluation = state.lastEvaluation;
  return {
    theme: { done: theme !== "", summary: theme || "a sortear" },
    plan: {
      done: filled === PLAN_FIELDS.length,
      summary: `plano: ${filled} de ${PLAN_FIELDS.length} campos`,
    },
    lesson: { done: state.durationSec !== null, summary: lessonSummary(state.durationSec, running) },
    questions: { done: asked > 0 && answered === asked, summary: questionsSummary(asked, answered) },
    result: {
      done: evaluation !== null,
      summary: evaluation
        ? `nota ${formatNumber(summarize(evaluation).score, 1)} de 25`
        : "sem avaliação ainda",
    },
  };
}

function lessonSummary(durationSec: number | null, running: boolean): string {
  if (running) return "em andamento";
  if (durationSec === null) return "ainda não dada";
  return `aula de ${Math.round(durationSec / 60)} min`;
}

function questionsSummary(asked: number, answered: number): string {
  if (asked === 0) return "sem perguntas ainda";
  if (answered === asked) return `${asked} perguntas respondidas`;
  return `${answered} de ${asked} respondidas`;
}

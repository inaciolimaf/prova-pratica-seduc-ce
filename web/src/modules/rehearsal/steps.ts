import type { RehearsalState } from "../../lib/store";
import { PLAN_FIELDS } from "./planFields";

/** The steps of the Simulado, in the order the candidate meets them. */
export type RehearsalStepId = "theme" | "plan" | "lesson" | "questions" | "result";

/** Whether the candidate has written anything in the plan yet. */
export function planStarted(state: RehearsalState): boolean {
  return PLAN_FIELDS.some((field) => (state.plan[field.key] ?? "").trim() !== "");
}

/**
 * The step the candidate does next: it is open by default, and its action is the solid primary of the screen. Steps
 * run in order (theme, plan, lesson, questions, result). The plan is next until she starts writing it. Null when all
 * are done.
 */
export function nextStep(state: RehearsalState): RehearsalStepId | null {
  if (state.theme.trim() === "") return "theme";
  if (state.durationSec === null && !planStarted(state)) return "plan";
  if (state.durationSec === null) return "lesson";
  if (state.questions.length === 0) return "questions";
  if (state.lastEvaluation === null) return "result";
  return null;
}

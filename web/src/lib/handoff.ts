import {
  EMPTY_PLAN,
  loadState,
  RESULT_RESET,
  saveState,
  type PlanFields,
  type RehearsalState,
} from "./store";

/** The fields a theme or a model lesson hands to the rehearsal ("Ensaiar", "Usar este plano no simulado"). */
export type RehearsalHandoff = Partial<
  Pick<RehearsalState, "subject" | "themeLabel" | "theme" | "cut" | "plan">
>;

export function hasPlanText(plan: PlanFields): boolean {
  return Object.values(plan).some((text) => text.trim() !== "");
}

/**
 * Writes the handoff into the saved rehearsal, keeping the rest of it. A handoff that changes the theme starts the
 * theme's work from scratch: the cut, the plan, the transcript and the result of the old theme go (unless the
 * handoff brings its own cut and plan, as the model lesson does). The caller then navigates to /simulado.
 */
export function sendToRehearsal(handoff: RehearsalHandoff): void {
  const saved = loadState();
  const themeChanges = handoff.theme !== undefined && handoff.theme !== saved.theme;
  saveState({
    ...saved,
    ...(themeChanges ? { ...RESULT_RESET, cut: "", plan: { ...EMPTY_PLAN } } : {}),
    ...handoff,
  });
}

/**
 * Whether "Ensaiar" a theme would throw away work the candidate has: the theme changes and the saved rehearsal has a
 * plan or a cut for the other one. The same theme keeps its work, so it asks nothing.
 */
export function themeReplacesWork(saved: RehearsalState, theme: string): boolean {
  return saved.theme !== theme && (hasPlanText(saved.plan) || saved.cut.trim() !== "");
}

/** Whether "Usar este plano no simulado" would replace a plan or a cut the candidate already wrote. */
export function lessonReplacesWork(saved: RehearsalState): boolean {
  return hasPlanText(saved.plan) || saved.cut.trim() !== "";
}

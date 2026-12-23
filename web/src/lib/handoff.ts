import { loadState, saveState, type RehearsalState } from "./store";

/** The fields a theme or a model lesson hands to the rehearsal ("Ensaiar", "Usar este plano no simulado"). */
export type RehearsalHandoff = Partial<
  Pick<RehearsalState, "subject" | "themeLabel" | "theme" | "cut" | "plan">
>;

/** Writes the handoff into the saved rehearsal, keeping the rest of it. The caller then navigates to /simulado. */
export function sendToRehearsal(handoff: RehearsalHandoff): void {
  saveState({ ...loadState(), ...handoff });
}

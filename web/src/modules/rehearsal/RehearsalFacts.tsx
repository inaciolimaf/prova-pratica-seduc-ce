import { Written } from "../../components/board";
import type { RehearsalState } from "../../lib/store";

/** The facts of the Simulado written on the board: the subject, the theme, and the time of the lesson and the questions. */
export function RehearsalFacts({ state }: { state: RehearsalState }) {
  return (
    <>
      <Written label="Disciplina">{state.subject}</Written>
      <Written label="Tema">{themeValue(state)}</Written>
      <Written label="Aula" ink="print">
        20 min
      </Written>
      <Written label="Arguição" ink="print">
        5 min
      </Written>
    </>
  );
}

/** "a sortear" until a theme is drawn or typed; a typed theme without a draw has no label of its own. */
function themeValue(state: RehearsalState): string {
  if (state.theme.trim() === "") return "a sortear";
  return state.themeLabel || "tema digitado";
}

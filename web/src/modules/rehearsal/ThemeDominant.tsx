import { Dominant } from "../../components/board";
import { Wipe } from "../../components/motion";
import { Button } from "../../components/ui";
import type { Subject } from "../../api/models";
import { RESULT_RESET } from "../../lib/store";
import { draw } from "./draw";
import type { RehearsalSession } from "./useRehearsalSession";

/**
 * The dominant element of the Simulado: the drawn or typed theme, in marker, with the candidate's cut beside it. With
 * no theme yet it says what to do, and the draw is the action under it. A new draw erases the old theme (Wipe).
 */
export function ThemeDominant({
  subject,
  session,
  primary,
}: {
  subject: Subject;
  session: RehearsalSession;
  primary: boolean;
}) {
  const { state, update } = session;
  const hasTheme = state.theme.trim() !== "";
  const noTheme2018 = subject.themes2018.length === 0;

  // A new theme starts its own result: the evaluation, the questions and the transcript of the old one go.
  const draw2018 = () => {
    const hit = draw(subject.themes2018);
    if (hit) update({ themeLabel: `Tema ${hit.index + 1} (2018)`, theme: hit.value, ...RESULT_RESET });
  };
  const draw2026 = () => {
    const hit = draw(subject.syllabus2026);
    if (hit)
      update({ themeLabel: `Tópico ${hit.index + 1} do programa 2026`, theme: hit.value, ...RESULT_RESET });
  };

  return (
    <div className="theme-dominant">
      <Wipe version={state.theme}>
        <Dominant
          figure={hasTheme ? state.theme : "Sorteie o tema da sua aula"}
          hand={hasTheme}
          meaning={dominantMeaning(hasTheme, state.cut)}
        />
      </Wipe>
      <div className="step-actions">
        <Button variant={primary ? "primary" : "outline"} onClick={draw2018} disabled={noTheme2018}>
          Sortear tema de 2018
        </Button>
        <Button onClick={draw2026} disabled={subject.syllabus2026.length === 0}>
          Sortear tópico do programa 2026
        </Button>
      </div>
      {noTheme2018 && (
        <p className="text-small text-muted">Em 2018 não houve AEE. Sorteie um tópico do programa de 2026.</p>
      )}
    </div>
  );
}

/** The cut (recorte) beside the theme, or a one-line prompt while it is empty. */
function dominantMeaning(hasTheme: boolean, cut: string): string {
  if (!hasTheme) return "Sem tema, não há plano nem aula para avaliar.";
  return cut.trim() !== "" ? cut : "Defina o recorte: a parte do tema que cabe em 20 minutos.";
}

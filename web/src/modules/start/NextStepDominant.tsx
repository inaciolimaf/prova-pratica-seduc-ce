import { Link } from "@tanstack/react-router";
import { Dominant } from "../../components/board";
import { buttonClass } from "../../components/ui";
import { nextStep, STARTING_STEPS } from "./steps";

/** The dominant element: the next step written in marker, its position under it, with its action as the primary; all done, the path points to the Simulado. */
export function NextStepDominant({ following }: { following: ReturnType<typeof nextStep> }) {
  if (following) {
    const position = STARTING_STEPS.indexOf(following) + 1;
    return (
      <Dominant hand figure={following.title} meaning={`Passo ${position} de ${STARTING_STEPS.length}`}>
        <Link to={following.to} className={buttonClass("primary")}>
          {following.linkLabel}
        </Link>
      </Dominant>
    );
  }
  return (
    <Dominant
      hand
      figure="Caminho concluído"
      meaning="Os sete passos estão feitos. Agora dê a aula completa no Simulado."
    >
      <Link to="/simulado" className={buttonClass("primary")}>
        Ir para o Simulado
      </Link>
    </Dominant>
  );
}

import { Link } from "@tanstack/react-router";
import { Dominant } from "../../components/board";
import { buttonClass } from "../../components/ui";
import { nextStep, STARTING_STEPS } from "./steps";

/** The dominant element: the next step, with its action as the primary; all done, the path points to the Simulado. */
export function NextStepDominant({ following }: { following: ReturnType<typeof nextStep> }) {
  if (following) {
    const position = STARTING_STEPS.indexOf(following) + 1;
    return (
      <Dominant figure={`Passo ${position} de ${STARTING_STEPS.length}`} meaning={following.title}>
        <Link to={following.to} className={buttonClass("primary")}>
          {following.linkLabel}
        </Link>
      </Dominant>
    );
  }
  return (
    <Dominant
      figure={`${STARTING_STEPS.length} de ${STARTING_STEPS.length}`}
      meaning="Caminho concluído: os sete passos estão feitos. Agora dê a aula completa no Simulado."
    >
      <Link to="/simulado" className={buttonClass("primary")}>
        Ir para o Simulado
      </Link>
    </Dominant>
  );
}

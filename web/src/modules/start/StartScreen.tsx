import { useState } from "react";
import { Board, BoardBody, BoardHeader, BoardSection, Ledge, Line } from "../../components/board";
import { loadState, saveState, type StartingStepId } from "../../lib/store";
import { MINI_LESSONS } from "./lessons";
import { MiniLessonBlock } from "./MiniLessonBlock";
import { NextStepDominant } from "./NextStepDominant";
import { StepRow } from "./StepRow";
import { nextStep, setStepDone, STARTING_STEPS } from "./steps";

/** "Primeiros passos": the seven steps for someone who knows nothing, and a short lesson on each part of the exam. */
export function StartScreen() {
  const [done, setDone] = useState<StartingStepId[]>(() => loadState().startingDone);
  const changeStep = (id: StartingStepId, checked: boolean) => {
    const next = setStepDone(done, id, checked);
    setDone(next);
    saveState({ ...loadState(), startingDone: next });
  };
  const following = nextStep(done);

  return (
    <Board>
      <BoardHeader dateline="Prova prática SEDUC-CE 2026, primeiros passos" title="Primeiros passos" />
      <BoardBody>
        <NextStepDominant following={following} />
        <BoardSection title="Os sete passos" titleId="passos-titulo">
          <p className="text-[0.95rem]" aria-live="polite">
            {done.length} de {STARTING_STEPS.length} feitos.
            {following ? ` Próximo: ${following.title}.` : " Todos os passos feitos."}
          </p>
          <ol className="start-list">
            {STARTING_STEPS.map((step, index) => (
              <StepRow
                key={step.id}
                step={step}
                index={index}
                checked={done.includes(step.id)}
                onChange={changeStep}
              />
            ))}
          </ol>
        </BoardSection>
        <Line weight="strong" />
        <BoardSection title="Aulas curtas para começar" titleId="aulas-titulo">
          {MINI_LESSONS.map((lesson, index) => (
            <div key={lesson.title}>
              {index > 0 && <Line />}
              <MiniLessonBlock lesson={lesson} />
            </div>
          ))}
        </BoardSection>
      </BoardBody>
      <Ledge>
        Nunca deu aula? Tudo bem. Siga os sete passos na ordem. Marque cada um quando terminar: a marcação
        fica salva neste navegador.
      </Ledge>
    </Board>
  );
}

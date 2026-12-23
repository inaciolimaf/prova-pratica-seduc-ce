import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { CARD_CLASS } from "../../components/ui";
import { loadState, saveState, type StartingStepId } from "../../lib/store";
import { MINI_LESSONS } from "./lessons";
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
    <div className="flex flex-col gap-6">
      <span className="text-[0.74rem] font-bold tracking-[0.09em] text-muted uppercase">Começo do zero</span>
      <h1 className="text-[clamp(1.7rem,4.5vw,2.4rem)] font-extrabold tracking-tight">Primeiros passos</h1>
      <p className="max-w-[65ch] text-[1.08rem] text-muted">
        Nunca deu aula? Tudo bem. Siga os sete passos na ordem. Marque cada um quando terminar: a marcação
        fica salva neste navegador.
      </p>

      <section aria-labelledby="passos-titulo" className={`${CARD_CLASS} flex flex-col gap-3`}>
        <h2 id="passos-titulo" className="text-[1.2rem] font-extrabold">
          Os sete passos
        </h2>
        <p className="text-[0.95rem]" aria-live="polite">
          {done.length} de {STARTING_STEPS.length} feitos.
          {following ? ` Próximo: ${following.title}.` : " Todos os passos feitos."}
        </p>
        <ol className="flex flex-col gap-3">
          {STARTING_STEPS.map((step, index) => {
            const checked = done.includes(step.id);
            return (
              <li key={step.id} className="flex flex-col gap-1 border-b border-line pb-3 last:border-b-0">
                <label className="flex min-h-11 cursor-pointer items-center gap-2.5">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(event) => changeStep(step.id, event.target.checked)}
                    className="size-5 accent-marker focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                  />
                  <span className={`font-bold ${checked ? "text-muted line-through" : ""}`}>
                    {index + 1}. {step.title}
                  </span>
                </label>
                <p className="pl-7 text-[0.95rem] text-muted">{step.text}</p>
                <p className="pl-7">
                  <Link to={step.to} className="font-bold text-marker underline">
                    {step.linkLabel}
                  </Link>
                </p>
              </li>
            );
          })}
        </ol>
      </section>

      <h2 className="text-[1.4rem] font-extrabold">Aulas curtas para começar</h2>
      {MINI_LESSONS.map((lesson) => (
        <section key={lesson.title} className={`${CARD_CLASS} flex flex-col gap-3`}>
          <h3 className="text-[1.1rem] font-extrabold">{lesson.title}</h3>
          <p>{lesson.intro}</p>
          {lesson.items && (
            <dl className="flex flex-col gap-2">
              {lesson.items.map((item) => (
                <div key={item.term}>
                  <dt className="font-bold">{item.term}</dt>
                  <dd className="text-muted">{item.text}</dd>
                </div>
              ))}
            </dl>
          )}
          {lesson.paragraphs?.map((text) => (
            <p key={text} className="text-muted">
              {text}
            </p>
          ))}
        </section>
      ))}
    </div>
  );
}

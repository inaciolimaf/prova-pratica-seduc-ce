import { ThemeStep } from "./ThemeStep";
import { PlanStep } from "./PlanStep";
import { LessonStep } from "./LessonStep";
import { QuestionsStep } from "./QuestionsStep";
import { ResultStep } from "./ResultStep";
import { useRehearsalSession } from "./useRehearsalSession";
import type { RehearsalState } from "../../lib/store";

export type RehearsalStepId = "theme" | "lesson" | "questions" | "result";

/**
 * The step the candidate does next: the only one whose action is the solid primary of the screen. Steps run in
 * order (theme, lesson, questions, result), so at most one is next; null when all are done.
 */
export function nextStep(state: RehearsalState): RehearsalStepId | null {
  if (state.theme.trim() === "") return "theme";
  if (state.durationSec === null) return "lesson";
  if (state.questions.length === 0) return "questions";
  if (state.lastEvaluation === null) return "result";
  return null;
}

/** "Simulado": the lesson in five steps, from the draw of the theme to the evaluation. */
export function RehearsalScreen() {
  const session = useRehearsalSession();
  const next = nextStep(session.state);
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-[clamp(1.7rem,4.5vw,2.4rem)] font-extrabold tracking-tight">
        Dê a aula. A banca IA avalia.
      </h1>
      <p className="max-w-[65ch] text-[1.08rem] text-muted">
        Fale como se estivesse na sala. A página transcreve sua fala, controla os 20 minutos, faz a arguição
        (as perguntas que a banca faz depois da aula) e dá a nota no barema (a tabela de critérios da
        CEV/UECE, em que cada critério vale pontos).
      </p>
      <ThemeStep session={session} isNext={next === "theme"} />
      <PlanStep session={session} />
      <LessonStep session={session} isNext={next === "lesson"} />
      <QuestionsStep session={session} isNext={next === "questions"} />
      <ResultStep session={session} isNext={next === "result"} />
    </div>
  );
}

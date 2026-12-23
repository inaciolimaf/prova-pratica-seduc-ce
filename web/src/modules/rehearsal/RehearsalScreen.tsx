import { ThemeStep } from "./ThemeStep";
import { PlanStep } from "./PlanStep";
import { LessonStep } from "./LessonStep";
import { QuestionsStep } from "./QuestionsStep";
import { ResultStep } from "./ResultStep";
import { useRehearsalSession } from "./useRehearsalSession";

/** "Simulado": the lesson in five steps, from the draw of the theme to the evaluation. */
export function RehearsalScreen() {
  const session = useRehearsalSession();
  return (
    <div className="flex flex-col gap-4">
      <span className="text-[0.74rem] font-bold tracking-[0.09em] text-muted uppercase">Simulado</span>
      <h1 className="text-[clamp(1.7rem,4.5vw,2.4rem)] font-extrabold tracking-tight">
        Dê a aula. A banca IA avalia.
      </h1>
      <p className="max-w-[65ch] text-[1.08rem] text-muted">
        Fale como se estivesse na sala. A página transcreve sua fala, controla os 20 minutos, faz a arguição
        (as perguntas que a banca faz depois da aula) e dá a nota no barema (a tabela de critérios da
        CEV/UECE, em que cada critério vale pontos).
      </p>
      <ThemeStep session={session} />
      <PlanStep session={session} />
      <LessonStep session={session} />
      <QuestionsStep session={session} />
      <ResultStep session={session} />
    </div>
  );
}

import { Button } from "../../components/ui";
import { ErrorView } from "../../components/States";
import { Countdown } from "./Countdown";
import { QuestionCard } from "./QuestionCard";
import { useAskQuestions } from "./useAskQuestions";
import type { RehearsalSession } from "./useRehearsalSession";

/** Step 4: the panel's three questions about the lesson, read aloud, answered by voice or by typing. */
export function QuestionsStep({ session, isOpen }: { session: RehearsalSession; isOpen: boolean }) {
  const { state, countdown, ready, ask } = useAskQuestions(session);
  return (
    <div className="step-stack">
      <p className="text-body text-muted">
        A banca faz três perguntas sobre a sua aula. Ouça e responda falando.
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant={isOpen ? "primary" : "outline"}
          onClick={() => ask.mutate()}
          loading={ask.isPending}
          disabled={!ready}
        >
          Receber as perguntas
        </Button>
        <Countdown remaining={countdown.remaining} />
      </div>
      {ask.isPending && (
        <p role="status" className="text-body text-muted">
          A banca está preparando as perguntas…
        </p>
      )}
      {!ready && (
        <p className="text-body text-muted">
          Dê a aula primeiro (ou cole a transcrição). As perguntas são sobre o que você falou.
        </p>
      )}
      {ask.isError && <ErrorView error={ask.error} onRetry={() => ask.mutate()} />}
      {state.questions.length > 0 && (
        <div className="flex flex-col">
          {state.questions.map((slot, index) => (
            <QuestionCard key={`${slot.who}-${index}`} index={index} slot={slot} session={session} />
          ))}
        </div>
      )}
    </div>
  );
}

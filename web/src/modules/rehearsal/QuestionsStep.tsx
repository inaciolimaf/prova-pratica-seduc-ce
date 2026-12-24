import { useMutation } from "@tanstack/react-query";
import { requestQuestions } from "../../api/panel";
import { ApiError } from "../../api/client";
import { ErrorView } from "../../components/States";
import { Button, TextAreaField } from "../../components/ui";
import { isSpeechSynthesisSupported, speak } from "../../lib/voice";
import { languageFor } from "../../lib/speech";
import type { QuestionSlot } from "../../lib/store";
import { MIN_TRANSCRIPT_FOR_QUESTIONS, questionsRequest } from "./context";
import { currentRun } from "./transcript";
import { StepFrame } from "./StepFrame";
import type { RehearsalSession } from "./useRehearsalSession";
import { formatClock } from "./timer";

const QUESTION_COUNT = 3;

/** Step 4: the panel's three questions about the lesson, read aloud, answered by voice or by typing. */
export function QuestionsStep({ session, isNext }: { session: RehearsalSession; isNext: boolean }) {
  const { state, update, countdown, dictation, target, setTarget } = session;
  const ready = currentRun(state.transcript).trim().length >= MIN_TRANSCRIPT_FOR_QUESTIONS;
  const ask = useMutation({
    mutationFn: async () => {
      const questions = await requestQuestions(questionsRequest(state));
      if (questions.length === 0) throw new ApiError(502, undefined);
      return questions.slice(0, QUESTION_COUNT);
    },
    onSuccess: (questions) => {
      const slots: QuestionSlot[] = questions.map((item) => ({
        who: item.who,
        question: item.question,
        answer: "",
      }));
      // The answers are replaced: a dictation still running would write into a slot of the old questions.
      if (typeof target === "number") {
        dictation.stop();
        setTarget(null);
      }
      update({ questions: slots });
      countdown.start();
      const first = slots[0];
      if (first && isSpeechSynthesisSupported())
        speak(`${first.who}: ${first.question}`, languageFor(state.subject));
    },
  });

  return (
    <StepFrame number={4} title="Arguição da banca · 5 minutos">
      <p className="text-[0.92rem] text-muted">
        A banca faz três perguntas sobre a sua aula. Ouça e responda falando.
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant={isNext ? "primary" : "outline"}
          onClick={() => ask.mutate()}
          loading={ask.isPending}
          disabled={!ready}
        >
          Receber as perguntas
        </Button>
        <Countdown remaining={countdown.remaining} />
      </div>
      {ask.isPending && (
        <p role="status" className="text-[0.92rem] text-muted">
          A banca está preparando as perguntas…
        </p>
      )}
      {!ready && (
        <p className="text-[0.92rem] text-muted">
          Dê a aula primeiro (ou cole a transcrição). As perguntas são sobre o que você falou.
        </p>
      )}
      {ask.isError && <ErrorView error={ask.error} onRetry={() => ask.mutate()} />}
      {state.questions.length > 0 && (
        <div className="flex flex-col gap-3">
          {state.questions.map((slot, index) => (
            <QuestionCard key={`${slot.who}-${index}`} index={index} slot={slot} session={session} />
          ))}
        </div>
      )}
    </StepFrame>
  );
}

/** The clock ticks every second, so only its end is announced: a live region on the ticking text would read it aloud. */
function Countdown({ remaining }: { remaining: number | null }) {
  if (remaining === null) return null;
  if (remaining === 0) {
    return (
      <span role="status" className="font-mono text-[1.2rem] font-bold tabular-nums">
        Tempo da arguição encerrado.
      </span>
    );
  }
  return (
    <span className="font-mono text-[1.2rem] font-bold tabular-nums">
      {`Arguição: ${formatClock(remaining)}`}
    </span>
  );
}

function QuestionCard({
  index,
  slot,
  session,
}: {
  index: number;
  slot: QuestionSlot;
  session: RehearsalSession;
}) {
  const { state, update, dictation, lesson, toggleAnswer, target } = session;
  const listening = dictation.listening && target === index;
  const setAnswer = (answer: string) =>
    update((prev) => ({
      questions: prev.questions.map((item, position) => (position === index ? { ...item, answer } : item)),
    }));

  return (
    <article className="flex flex-col gap-2.5 rounded-lg border border-line bg-bg p-3">
      <span className="text-[0.92rem] font-bold text-muted">{slot.who}</span>
      <p>{slot.question}</p>
      <div className="flex flex-wrap gap-2">
        {isSpeechSynthesisSupported() && (
          <Button
            onClick={() => speak(`${slot.who}: ${slot.question}`, languageFor(state.subject))}
            className="min-h-9 px-3 py-1.5 text-[0.85rem]"
          >
            Ouvir pergunta
          </Button>
        )}
        {dictation.supported && (
          <Button
            onClick={() => toggleAnswer(index)}
            disabled={lesson.running}
            className="min-h-9 px-3 py-1.5 text-[0.85rem]"
          >
            {listening ? "Parar" : "Responder falando"}
          </Button>
        )}
      </div>
      <TextAreaField
        label={`Resposta à pergunta ${index + 1}`}
        rows={3}
        value={slot.answer}
        onChange={(event) => setAnswer(event.target.value)}
      />
    </article>
  );
}

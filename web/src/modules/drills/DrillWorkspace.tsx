import { Button, Note, TextAreaField } from "../../components/ui";
import { ErrorView } from "../../components/States";
import type { DrillId } from "../../api/models";
import type { DrillRecord } from "../../lib/store";
import { formatClock, TIME_OUT_NOTICE } from "../rehearsal";
import { FeedbackCard } from "./FeedbackCard";
import { MIN_WORDS_FOR_FEEDBACK, wordCount, type DrillTopic } from "./drills";
import { useDrillSession } from "./useDrillSession";

/** One drill: the clock, the dictation (or the typing), the question of the "answer" drill and the feedback. */
export function DrillWorkspace({
  drill,
  topic,
  onSaved,
}: {
  drill: DrillId;
  topic: DrillTopic;
  onSaved: (record: DrillRecord) => void;
}) {
  const s = useDrillSession(drill, topic, onSaved);
  const words = wordCount(s.transcript);
  const hint = sendHint(s, words);
  const canSend = hint === null && !s.feedback.isPending;
  return (
    <section aria-labelledby="treino-titulo" className="flex flex-col gap-3.5">
      <h2 id="treino-titulo" className="text-[1.2rem] font-extrabold">
        {s.info.label} · {s.info.minutes} min
      </h2>
      <p>{s.info.goal}</p>
      <p role="timer" aria-label="Tempo restante" className="font-mono text-[2.2rem] font-bold tabular-nums">
        {formatClock(s.remaining)}
      </p>
      <div className="flex flex-wrap gap-2.5">
        {s.phase === "running" ? (
          <Button variant="danger" onClick={s.stop}>
            Parar agora
          </Button>
        ) : (
          <Button variant="primary" onClick={s.start}>
            {s.phase === "finished" ? "Começar de novo" : "Começar"}
          </Button>
        )}
      </div>
      {!s.dictation.supported && (
        <Note tone="amber">Este navegador não tem ditado. Digite sua fala no campo abaixo.</Note>
      )}
      {s.dictation.error && (
        <p role="alert" className="text-red">
          {s.dictation.error}
        </p>
      )}
      {s.phase === "finished" && (
        <p role="status" className="font-bold">
          {s.endedByClock ? TIME_OUT_NOTICE : "Treino encerrado. Veja o retorno quando quiser."}
        </p>
      )}
      {s.info.id === "answer" && <QuestionBox session={s} />}
      <TextAreaField
        label="Sua fala"
        hint={`${words} de ${MIN_WORDS_FOR_FEEDBACK} palavras para receber retorno. Você pode digitar ou ditar.`}
        rows={5}
        value={s.transcript}
        onChange={(event) => s.setTranscript(event.target.value)}
      />
      <div className="flex flex-wrap gap-2.5">
        <Button
          variant="primary"
          loading={s.feedback.isPending}
          disabled={!canSend}
          aria-describedby={hint ? "retorno-dica" : undefined}
          onClick={() => s.feedback.mutate()}
        >
          {s.feedback.isPending ? "Lendo sua fala…" : "Receber retorno"}
        </Button>
      </div>
      {hint && (
        <p id="retorno-dica" className="text-[0.86rem] text-muted">
          {hint}
        </p>
      )}
      {s.feedback.isError && <ErrorView error={s.feedback.error} onRetry={() => s.feedback.mutate()} />}
      {s.feedback.data && <FeedbackCard feedback={s.feedback.data.feedback} onAgain={s.again} />}
    </section>
  );
}

type Session = ReturnType<typeof useDrillSession>;

/**
 * Why "Receber retorno" is off, in plain words, or null when it can be pressed. The server refuses fewer than 25
 * words (422) and reads the text only when the drill is over: the clock and the dictation have stopped.
 */
export function sendHint(s: Session, words: number): string | null {
  if (s.needsQuestion) return "Peça a pergunta da banca antes de receber o retorno.";
  if (s.phase === "running" || s.dictation.listening) return "Pare o treino antes de receber o retorno.";
  if (words < MIN_WORDS_FOR_FEEDBACK) {
    const missing = MIN_WORDS_FOR_FEEDBACK - words;
    return `Faltam ${missing} ${missing === 1 ? "palavra" : "palavras"} para receber o retorno.`;
  }
  return null;
}

/** The question of the "answer" drill: asked once, then answered within the two minutes. */
function QuestionBox({ session }: { session: Session }) {
  const { question } = session;
  return (
    <div className="flex flex-col gap-2.5 rounded-lg border border-line p-3.5">
      <p className="font-bold">Pergunta da banca</p>
      {question.data ? (
        <p className="text-[1.05rem]">{question.data.question}</p>
      ) : (
        <p className="text-muted">Ainda não há pergunta.</p>
      )}
      {question.isError && <ErrorView error={question.error} onRetry={() => question.mutate()} />}
      <div>
        <Button loading={question.isPending} onClick={() => question.mutate()}>
          {question.isPending
            ? "Pedindo a pergunta…"
            : question.data
              ? "Outra pergunta"
              : "Receber uma pergunta da banca"}
        </Button>
      </div>
    </div>
  );
}

import { Dominant } from "../../components/board";
import type { DrillId } from "../../api/models";
import type { DrillRecord } from "../../lib/store";
import { ErrorView } from "../../components/States";
import { Button, Note, TextAreaField } from "../../components/ui";
import { formatClock, TIME_OUT_NOTICE } from "../rehearsal";
import { DrillClock } from "./DrillClock";
import { FeedbackCard } from "./FeedbackCard";
import { QuestionBox } from "./QuestionBox";
import { MIN_WORDS_FOR_FEEDBACK, wordCount, type DrillTopic } from "./drills";
import { useDrillSession } from "./useDrillSession";

/** One drill: the part as the dominant element, the clock, the dictation (or the typing), the question and the feedback. */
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
    <section aria-label="Treino escolhido" className="drill-workspace">
      <Dominant figure={s.info.label} meaning={s.info.goal}>
        <div>
          {s.phase === "running" ? (
            <Button variant="danger" onClick={s.stop}>
              Parar agora
            </Button>
          ) : (
            <Button variant={s.phase === "ready" ? "primary" : "outline"} onClick={s.start}>
              {s.phase === "finished" ? "Começar de novo" : "Começar"}
            </Button>
          )}
        </div>
      </Dominant>
      <DrillClock
        text={formatClock(s.remaining)}
        listening={s.dictation.listening}
        supported={s.dictation.supported}
      />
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
          variant={s.phase === "ready" ? "outline" : "primary"}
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

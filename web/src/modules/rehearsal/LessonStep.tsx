import { Button, Callout, CheckField, TextAreaField } from "../../components/ui";
import { clockLabel } from "./timer";
import { StepFrame } from "./StepFrame";
import type { RehearsalSession } from "./useRehearsalSession";

/** Step 3: the 20-minute lesson, the clock (hidden by default), the dictation and the transcript. */
export function LessonStep({ session, isNext }: { session: RehearsalSession; isNext: boolean }) {
  const { state, update, lesson, dictation, notice } = session;
  const clock = clockLabel({
    running: lesson.running,
    showTimer: state.showTimer,
    elapsedSec: lesson.elapsedSec,
    durationSec: state.durationSec,
  });
  const micText = dictation.listening ? "ouvindo" : "microfone parado";
  const live = dictation.error ?? (dictation.interim || notice || "");

  return (
    <StepFrame
      number={3}
      title="A aula · 20 minutos"
      aside={
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[0.8rem] font-bold ${dictation.listening ? "bg-red-soft text-red" : "bg-line text-ink"}`}
        >
          {micText}
        </span>
      }
    >
      <div className="flex flex-wrap gap-4">
        <CheckField
          label="Mostrar o cronômetro"
          hint="(na prova não pode relógio)"
          checked={state.showTimer}
          onChange={(event) => update({ showTimer: event.target.checked })}
        />
        <CheckField
          label="Bipe aos 15 minutos"
          checked={state.beep15}
          onChange={(event) => update({ beep15: event.target.checked })}
        />
      </div>
      <p className={clock.hidden ? "clock-hidden" : "clock"}>{clock.text}</p>
      <div className="flex flex-wrap gap-2.5">
        <Button
          variant={isNext ? "primary" : "outline"}
          onClick={session.startLesson}
          disabled={lesson.running}
        >
          {state.durationSec === null ? "Entrar na sala e começar" : "Começar de novo"}
        </Button>
        <Button variant="danger" onClick={session.endLesson} disabled={!lesson.running}>
          Encerrar aula
        </Button>
      </div>
      {/* The one live region of the lesson: the end of time, a notice and the microphone's errors are announced here. */}
      <p
        role={dictation.error ? "alert" : "status"}
        aria-live={dictation.error ? undefined : "polite"}
        className={`min-h-6 text-[0.95rem] italic ${dictation.error ? "text-red" : "text-muted"}`}
      >
        {live}
      </p>
      {!dictation.supported && (
        <Callout tone="amber">
          Neste navegador o microfone não está disponível: digite a aula ou cole a transcrição de um gravador
          do celular. O microfone funciona no Chrome ou Edge e no app do Claude no computador.
        </Callout>
      )}
      <TextAreaField
        label="Transcrição da aula"
        rows={10}
        hint="Aparece sozinha enquanto você fala. Sem microfone, digite ou cole aqui o que falou."
        value={state.transcript}
        onChange={(event) => update({ transcript: event.target.value })}
      />
    </StepFrame>
  );
}

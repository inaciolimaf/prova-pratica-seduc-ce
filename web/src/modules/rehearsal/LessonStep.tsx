import { Button, Callout, CheckField, TextAreaField } from "../../components/ui";
import { MicIcon, MicOffIcon } from "../../components/icons";
import { LessonClock } from "./LessonClock";
import type { RehearsalSession } from "./useRehearsalSession";

/** Step 3: the 20-minute lesson: the wall clock (covered when she asked not to see it), the dictation and the transcript. */
export function LessonStep({ session, isOpen }: { session: RehearsalSession; isOpen: boolean }) {
  const { state, update, lesson, dictation, notice } = session;
  const live = dictation.error ?? (dictation.interim || notice || "");

  return (
    <div className="step-stack">
      <div className="step-options">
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
      <LessonClock session={session} />
      <span className="mic-badge" data-listening={dictation.listening ? "" : undefined}>
        {dictation.listening ? <MicIcon className="size-4" /> : <MicOffIcon className="size-4" />}
        {dictation.listening ? "ouvindo" : "microfone parado"}
      </span>
      <div className="step-actions">
        <Button
          variant={isOpen && !lesson.running ? "primary" : "outline"}
          onClick={session.startLesson}
          disabled={lesson.running}
        >
          {state.durationSec === null ? "Entrar na sala e começar" : "Começar de novo"}
        </Button>
        <Button
          variant={lesson.running ? "danger" : "outline"}
          onClick={session.endLesson}
          disabled={!lesson.running}
        >
          Encerrar aula
        </Button>
      </div>
      {/* The one live region of the lesson: the end of time, a notice and the microphone's errors are announced here. */}
      <p
        role={dictation.error ? "alert" : "status"}
        aria-live={dictation.error ? undefined : "polite"}
        className={`min-h-6 italic ${dictation.error ? "text-red" : "text-muted"}`}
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
    </div>
  );
}

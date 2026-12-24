import { useState } from "react";
import { Button, TextAreaField } from "../../components/ui";
import { downloadPlan } from "../../lib/download";
import { EMPTY_PLAN, type PlanFields } from "../../lib/store";
import { lessonContext } from "./context";
import { StepFrame } from "./StepFrame";
import type { RehearsalSession } from "./useRehearsalSession";
import { PlanWizard } from "./PlanWizard";
import { usePlanReview } from "./usePlanReview";

type PlanMode = "free" | "help";

const SELECTED_MODE = "shadow-[inset_0_-3px_0_0_var(--ink)]";

const FIELDS: { key: keyof PlanFields; label: string; hint?: string; rows: number }[] = [
  {
    key: "objectives",
    label: "Objetivos",
    hint: "Verbos observáveis: identificar, explicar, comparar, resolver.",
    rows: 3,
  },
  { key: "content", label: "Conteúdo programático", rows: 3 },
  { key: "methodology", label: "Metodologia e recursos pedagógicos", rows: 3 },
  { key: "assessment", label: "Avaliação", rows: 2 },
  { key: "references", label: "Indicações bibliográficas", rows: 2 },
];

/** Step 2: the lesson plan in the CEV model, the panel's review of it and the Word file. */
export function PlanStep({ session }: { session: RehearsalSession }) {
  const { state, update } = session;
  const [mode, setMode] = useState<PlanMode>("free");
  // The question of the wizard lives here, so that switching the mode and back keeps it.
  const [wizardIndex, setWizardIndex] = useState(0);
  const review = usePlanReview(() => lessonContext(state));
  const hasTheme = state.theme.trim() !== "";
  const setField = (key: keyof PlanFields, value: string) =>
    update((prev) => ({ plan: { ...prev.plan, [key]: value } }));

  return (
    <StepFrame number={2} title="Plano de aula">
      <div role="group" aria-label="Como preencher" className="flex flex-wrap gap-2">
        {(["free", "help"] as const).map((option) => (
          <Button
            key={option}
            aria-pressed={mode === option}
            onClick={() => setMode(option)}
            // The selected mode is marked by an ink rule under it, not by a fill: a fill means "press me".
            className={`min-h-9 px-3 py-1.5 text-[0.88rem] ${mode === option ? SELECTED_MODE : ""}`}
          >
            {option === "free" ? "Escrever livremente" : "Montar com ajuda"}
          </Button>
        ))}
      </div>
      {mode === "help" ? (
        <PlanWizard
          session={session}
          index={wizardIndex}
          onIndex={setWizardIndex}
          onDone={() => setMode("free")}
        />
      ) : (
        // The five free-text fields sit in one disclosure. It starts open so that the fields are there to fill in.
        <details open className="group rounded-lg border border-line p-3">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 font-bold [&::-webkit-details-marker]:hidden">
            Campos do plano (5 textos)
            <span aria-hidden className="text-[0.86rem] font-normal text-muted group-open:hidden">
              mostrar
            </span>
            <span aria-hidden className="text-[0.86rem] font-normal text-muted hidden group-open:inline">
              recolher
            </span>
          </summary>
          <div className="mt-3 flex flex-col gap-3.5">
            {FIELDS.map((field) => (
              <TextAreaField
                key={field.key}
                label={field.label}
                hint={field.hint}
                rows={field.rows}
                value={state.plan[field.key] ?? EMPTY_PLAN[field.key]}
                onChange={(event) => setField(field.key, event.target.value)}
              />
            ))}
          </div>
        </details>
      )}
      <div className="flex flex-wrap gap-2.5">
        <Button onClick={review.review} loading={review.loading} disabled={!hasTheme}>
          {review.loading ? "A banca está lendo o plano…" : "Revisar o plano com a banca"}
        </Button>
        <Button
          onClick={() =>
            downloadPlan({
              subject: state.subject,
              themeLabel: state.themeLabel,
              theme: state.theme,
              plan: state.plan,
            })
          }
        >
          Baixar plano (.doc, Verdana 9)
        </Button>
      </div>
      {!hasTheme && <p className="text-[0.86rem] text-muted">Sorteie ou digite um tema primeiro.</p>}
      <PlanOutput text={review.text} loading={review.loading} error={review.error} onRetry={review.review} />
    </StepFrame>
  );
}

function PlanOutput({
  text,
  loading,
  error,
  onRetry,
}: {
  text: string;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}) {
  // The status line is in the page before the text arrives: a change in it is what the screen reader announces.
  const done = !loading && !error && text !== "";
  return (
    <>
      <p role="status" className="text-[0.92rem] text-muted">
        {done ? "A banca terminou o parecer." : ""}
      </p>
      {error ? (
        <div role="alert" className="rounded-lg border border-red bg-red-soft p-3 text-ink">
          <p>{error}</p>
          <Button className="mt-3" onClick={onRetry}>
            Tentar de novo
          </Button>
        </div>
      ) : (
        text !== "" && (
          <div
            aria-busy={loading}
            className="rounded-lg border border-line bg-bg px-3 py-3 text-[0.95rem] whitespace-pre-wrap"
          >
            {text}
          </div>
        )
      )}
    </>
  );
}

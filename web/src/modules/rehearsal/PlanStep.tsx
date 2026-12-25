import { Button } from "../../components/ui";
import { downloadPlan } from "../../lib/download";
import { PlanFieldsSheet } from "./PlanFieldsSheet";
import { PlanReview } from "./PlanReview";
import { PlanWizard } from "./PlanWizard";
import type { PlanPanel, PlanMode } from "./usePlanPanel";
import type { RehearsalSession } from "./useRehearsalSession";

const MODES: { value: PlanMode; label: string }[] = [
  { value: "free", label: "Escrever livremente" },
  { value: "help", label: "Montar com ajuda" },
];

/** Step 2: the lesson plan, on a sheet held by a blue magnet (or the wizard), the panel's review and the Word file. */
export function PlanStep({
  session,
  plan,
  isOpen,
}: {
  session: RehearsalSession;
  plan: PlanPanel;
  isOpen: boolean;
}) {
  const { state } = session;
  const { mode, setMode, wizardIndex, setWizardIndex, review } = plan;
  const hasTheme = state.theme.trim() !== "";

  return (
    <div className="step-stack">
      <div role="group" aria-label="Como preencher" className="step-modes">
        {MODES.map((option) => (
          <button
            key={option.value}
            type="button"
            className="rehearsal-mode"
            aria-pressed={mode === option.value}
            onClick={() => setMode(option.value)}
          >
            {option.label}
          </button>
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
        <PlanFieldsSheet session={session} />
      )}
      <div className="step-actions">
        <Button
          variant={isOpen && mode === "free" && hasTheme ? "primary" : "outline"}
          onClick={review.review}
          loading={review.loading}
          disabled={!hasTheme}
        >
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
      {!hasTheme && <p className="text-small text-muted">Sorteie ou digite um tema primeiro.</p>}
      <PlanReview review={review} />
    </div>
  );
}

import type { ReactNode } from "react";
import { StepRow } from "./StepRow";
import type { StepStatus } from "./stepStatus";
import type { RehearsalStepId } from "./steps";

const STEPS: { id: RehearsalStepId; number: number; title: string }[] = [
  { id: "theme", number: 1, title: "Sorteio do tema" },
  { id: "plan", number: 2, title: "Plano de aula" },
  { id: "lesson", number: 3, title: "A aula" },
  { id: "questions", number: 4, title: "Arguição da banca" },
  { id: "result", number: 5, title: "Resultado" },
];

/** The five steps, one row each; the open one shows its content under its row. */
export function StepList({
  statuses,
  open,
  onToggle,
  onPin,
  panels,
}: {
  statuses: Record<RehearsalStepId, StepStatus>;
  open: RehearsalStepId | null;
  onToggle: (step: RehearsalStepId) => void;
  onPin: (step: RehearsalStepId) => void;
  panels: Record<RehearsalStepId, ReactNode>;
}) {
  return (
    <ol className="steps">
      {STEPS.map((step) => (
        <StepRow
          key={step.id}
          id={step.id}
          number={step.number}
          title={step.title}
          done={statuses[step.id].done}
          summary={statuses[step.id].summary}
          open={open === step.id}
          onToggle={() => onToggle(step.id)}
          onFocusWithin={() => onPin(step.id)}
        >
          {panels[step.id]}
        </StepRow>
      ))}
    </ol>
  );
}

import { useEffect, useRef } from "react";
import { Button, TextAreaField } from "../../components/ui";
import { lessonContext } from "./context";
import { appendLine, WIZARD_STEPS, wizardPatch, wizardValue, type WizardStep } from "./wizardSteps";
import { useSuggestion, SuggestionPanel } from "./WizardSuggestion";
import { WizardReferences } from "./WizardReferences";
import type { RehearsalSession } from "./useRehearsalSession";

/**
 * "Montar com ajuda": one question of the plan at a time. The answer box is the plan field itself, so the free form
 * and the wizard always show the same text. "Pedir sugestão" asks the panel's coach; "Usar sugestão" fills the field.
 */
export function PlanWizard({
  session,
  index,
  onIndex,
  onDone,
}: {
  session: RehearsalSession;
  index: number;
  onIndex: (index: number) => void;
  onDone: () => void;
}) {
  const { state, update } = session;
  const heading = useRef<HTMLHeadingElement>(null);
  const shownIndex = useRef(index);
  const step: WizardStep = WIZARD_STEPS[index] ?? WIZARD_STEPS[0]!;
  const value = wizardValue(state, step.id);
  const suggestion = useSuggestion(
    step.id,
    () => lessonContext(state),
    () => wizardValue(state, step.id),
  );
  const hasTheme = state.theme.trim() !== "";
  const isLast = index === WIZARD_STEPS.length - 1;

  // A new question moves the focus to its title: the screen reader reads the question, not the button pressed.
  useEffect(() => {
    if (shownIndex.current === index) return;
    shownIndex.current = index;
    heading.current?.focus();
  }, [index]);

  const go = (next: number) => {
    onIndex(next);
    suggestion.reset();
  };
  const write = (text: string) => update(wizardPatch(step.id, text));

  return (
    <div className="flex flex-col gap-3.5">
      <p className="text-[0.9rem] text-muted">
        Passo {index + 1} de {WIZARD_STEPS.length}: {step.title}
      </p>
      <h3 ref={heading} tabIndex={-1} className="text-[1.05rem] font-bold focus:outline-none">
        {step.label}
      </h3>
      <p>{step.explanation}</p>
      <p className="text-muted">Exemplo: {step.example}</p>
      {step.id === "references" && (
        <WizardReferences subject={state.subject} onAdd={(citation) => write(appendLine(value, citation))} />
      )}
      <TextAreaField
        label="Sua resposta"
        hint="Escreva com suas palavras, mesmo que pela metade. A sugestão usa o que você escrever."
        rows={3}
        value={value}
        onChange={(event) => write(event.target.value)}
      />
      <div className="flex flex-wrap gap-2.5">
        <Button onClick={() => suggestion.mutate()} loading={suggestion.isPending} disabled={!hasTheme}>
          {suggestion.isPending ? "Pedindo sugestão…" : "Pedir sugestão"}
        </Button>
      </div>
      <SuggestionPanel mutation={suggestion} onUse={write} onRetry={() => suggestion.mutate()} />
      <nav aria-label="Perguntas do plano" className="flex flex-wrap justify-between gap-2.5">
        <Button disabled={index === 0} onClick={() => go(index - 1)}>
          Voltar
        </Button>
        {isLast ? (
          <Button variant="primary" onClick={onDone}>
            Ver o plano completo
          </Button>
        ) : (
          <Button variant="primary" onClick={() => go(index + 1)}>
            Próximo
          </Button>
        )}
      </nav>
    </div>
  );
}

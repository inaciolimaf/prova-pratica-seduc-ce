import { useState } from "react";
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
export function PlanWizard({ session, onDone }: { session: RehearsalSession; onDone: () => void }) {
  const [index, setIndex] = useState(0);
  const { state, update } = session;
  const step: WizardStep = WIZARD_STEPS[index] ?? WIZARD_STEPS[0]!;
  const value = wizardValue(state, step.id);
  const suggestion = useSuggestion(
    step.id,
    () => lessonContext(state),
    () => wizardValue(state, step.id),
  );
  const hasTheme = state.theme.trim() !== "";
  const isLast = index === WIZARD_STEPS.length - 1;

  const go = (next: number) => {
    setIndex(next);
    suggestion.reset();
  };
  const write = (text: string) => update(wizardPatch(step.id, text));

  return (
    <div className="flex flex-col gap-3.5">
      <p className="text-[0.9rem] text-muted">
        Passo {index + 1} de {WIZARD_STEPS.length}: {step.title}
      </p>
      <h3 className="text-[1.05rem] font-bold">{step.label}</h3>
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

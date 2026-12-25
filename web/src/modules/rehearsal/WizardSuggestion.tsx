import { useMutation } from "@tanstack/react-query";
import { errorMessage } from "../../api/client";
import type { PlanStepId, PlanStepSuggestion } from "../../api/models";
import { requestPlanStep } from "../../api/training";
import type { LessonContext } from "../../api/models";
import { Button } from "../../components/ui";
import { AlertIcon } from "../../components/icons";

/**
 * "Pedir sugestão" and its answer: the suggestion (used with "Usar sugestão"), the tips and up to three options.
 * The answer is announced once, when it arrives.
 */
export function useSuggestion(step: PlanStepId, context: () => LessonContext, notes: () => string) {
  return useMutation({
    mutationFn: (): Promise<PlanStepSuggestion> =>
      requestPlanStep({ context: context(), step, notes: notes() }),
  });
}

export function SuggestionPanel({
  mutation,
  onUse,
  onRetry,
}: {
  mutation: ReturnType<typeof useSuggestion>;
  onUse: (text: string) => void;
  onRetry: () => void;
}) {
  if (mutation.isError) {
    return (
      <div role="alert" className="error-block">
        <p className="error-line">
          <AlertIcon className="size-5 shrink-0" />
          {errorMessage(mutation.error)}
        </p>
        <Button className="mt-3" onClick={onRetry}>
          Tentar de novo
        </Button>
      </div>
    );
  }
  const answer = mutation.data;
  if (!answer) return null;
  return (
    <div aria-live="polite" className="suggestion">
      <p className="font-bold">Sugestão</p>
      <p className="whitespace-pre-line">{answer.suggestion}</p>
      <div>
        <Button onClick={() => onUse(answer.suggestion)}>Usar sugestão</Button>
      </div>
      {answer.tips.length > 0 && (
        <div>
          <p className="font-bold">Por que funciona</p>
          <ul className="list-disc pl-6">
            {answer.tips.map((tip, index) => (
              <li key={index}>{tip}</li>
            ))}
          </ul>
        </div>
      )}
      {(answer.options ?? []).length > 0 && (
        <div className="flex flex-col gap-2">
          <p className="font-bold">Outras opções</p>
          {(answer.options ?? []).map((option, index) => (
            <div key={index} className="flex flex-col items-start gap-2">
              <p>{option}</p>
              <Button onClick={() => onUse(option)}>Usar esta</Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

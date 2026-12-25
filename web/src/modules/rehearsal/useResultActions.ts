import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { requestEvaluation, requestEvaluationPrompt } from "../../api/panel";
import { MAX_HISTORY } from "../../lib/store";
import { evaluationRequest } from "./context";
import { historyEntry } from "./evaluation";
import type { RehearsalSession } from "./useRehearsalSession";

/**
 * The two actions of the result step: the panel's evaluation (saved to the history) and the request to copy for
 * another AI. The evaluation is saved by the mutation itself, so it lands even if the step is closed meanwhile.
 */
export function useResultActions({ state, update }: RehearsalSession) {
  const [copyStatus, setCopyStatus] = useState<string | null>(null);
  const [manualPrompt, setManualPrompt] = useState<string | null>(null);

  const evaluate = useMutation({
    mutationFn: () => requestEvaluation(evaluationRequest(state)),
    onSuccess: (result) => {
      update((prev) => ({
        lastEvaluation: result,
        history: [historyEntry(prev, result, new Date()), ...prev.history].slice(0, MAX_HISTORY),
      }));
    },
  });

  const copy = useMutation({
    mutationFn: () => requestEvaluationPrompt(evaluationRequest(state)),
    onMutate: () => {
      setCopyStatus(null);
      setManualPrompt(null);
    },
    onSuccess: async ({ prompt }) => {
      try {
        await navigator.clipboard.writeText(prompt);
        setCopyStatus("Texto copiado. Cole numa IA (ChatGPT, Gemini, claude.ai).");
      } catch {
        setCopyStatus("Não deu para copiar sozinho. Selecione o texto abaixo e copie:");
        setManualPrompt(prompt);
      }
    },
  });

  return { evaluate, copy, copyStatus, manualPrompt };
}

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { requestEvaluation, requestEvaluationPrompt } from "../../api/panel";
import { ErrorView } from "../../components/States";
import { Button } from "../../components/ui";
import { MAX_HISTORY } from "../../lib/store";
import { evaluationRequest, metricsOf, MIN_WORDS_TO_EVALUATE } from "./context";
import { historyEntry } from "./evaluation";
import { ResultView } from "./ResultView";
import { StepFrame } from "./StepFrame";
import type { RehearsalSession } from "./useRehearsalSession";

/** Step 5: the panel's evaluation (saved to the history), or the request to copy for another AI. */
export function ResultStep({ session, isNext }: { session: RehearsalSession; isNext: boolean }) {
  const { state, update } = session;
  const evaluation = state.lastEvaluation;
  const [copyStatus, setCopyStatus] = useState<string | null>(null);
  const [manualPrompt, setManualPrompt] = useState<string | null>(null);
  const short = metricsOf(state).words < MIN_WORDS_TO_EVALUATE;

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

  const status = short
    ? "A transcrição está curta demais para avaliar. Dê a aula ou cole o texto dela."
    : evaluate.isPending
      ? "A banca está avaliando. Leva de 30 segundos a 2 minutos…"
      : "";

  return (
    <StepFrame number={5} title="Resultado">
      <div className="flex flex-wrap gap-2.5">
        <Button
          variant={isNext ? "primary" : "outline"}
          loading={evaluate.isPending}
          disabled={short}
          onClick={() => evaluate.mutate()}
        >
          Avaliar minha aula
        </Button>
        <Button loading={copy.isPending} onClick={() => copy.mutate()}>
          Copiar texto para outra IA
        </Button>
      </div>
      {status && (
        <p aria-live="polite" className="text-[0.92rem] text-muted">
          {status}
        </p>
      )}
      {evaluate.isError && <ErrorView error={evaluate.error} onRetry={() => evaluate.mutate()} />}
      {copy.isError && <ErrorView error={copy.error} onRetry={() => copy.mutate()} />}
      {copyStatus && (
        <p aria-live="polite" className="text-[0.92rem] text-muted">
          {copyStatus}
        </p>
      )}
      {manualPrompt && (
        <textarea
          readOnly
          rows={6}
          aria-label="Pedido para copiar"
          className="w-full rounded-lg border border-line bg-bg p-2 font-body"
          value={manualPrompt}
          onFocus={(event) => event.target.select()}
        />
      )}
      {evaluation && (
        <ResultView evaluation={evaluation} metrics={metricsOf(state)} durationSec={state.durationSec} />
      )}
    </StepFrame>
  );
}

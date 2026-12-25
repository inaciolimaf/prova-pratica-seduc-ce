import { Button } from "../../components/ui";
import { ErrorView } from "../../components/States";
import { metricsOf, MIN_WORDS_TO_EVALUATE } from "./context";
import { ResultView } from "./ResultView";
import { useResultActions } from "./useResultActions";
import type { RehearsalSession } from "./useRehearsalSession";

/** Step 5: the panel's evaluation, written on its score sheet, or the request to copy for another AI. */
export function ResultStep({ session, isOpen }: { session: RehearsalSession; isOpen: boolean }) {
  const { state } = session;
  const { evaluate, copy, copyStatus, manualPrompt } = useResultActions(session);
  const short = metricsOf(state).words < MIN_WORDS_TO_EVALUATE;
  const status = short
    ? "A transcrição está curta demais para avaliar. Dê a aula ou cole o texto dela."
    : evaluate.isPending
      ? "A banca está avaliando. Leva de 30 segundos a 2 minutos…"
      : "";

  return (
    <div className="step-stack">
      <div className="step-actions">
        <Button
          variant={isOpen ? "primary" : "outline"}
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
        <p aria-live="polite" className="text-body text-muted">
          {status}
        </p>
      )}
      {evaluate.isError && <ErrorView error={evaluate.error} onRetry={() => evaluate.mutate()} />}
      {copy.isError && <ErrorView error={copy.error} onRetry={() => copy.mutate()} />}
      {copyStatus && (
        <p aria-live="polite" className="text-body text-muted">
          {copyStatus}
        </p>
      )}
      {manualPrompt && (
        <textarea
          readOnly
          rows={6}
          aria-label="Pedido para copiar"
          className="manual-copy"
          value={manualPrompt}
          onFocus={(event) => event.target.select()}
        />
      )}
      {state.lastEvaluation && (
        <ResultView
          evaluation={state.lastEvaluation}
          metrics={metricsOf(state)}
          durationSec={state.durationSec}
        />
      )}
    </div>
  );
}

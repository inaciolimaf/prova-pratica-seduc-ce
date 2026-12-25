import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Board, BoardBody, BoardHeader, Dominant, Ledge, Line } from "../../components/board";
import { RollingNumber } from "../../components/motion";
import { buttonClass } from "../../components/ui";
import { formatDateTime, formatNumber } from "../../lib/formatting";
import { TARGET_SCORE } from "../../lib/scoring";
import { loadState, type HistoryEntry } from "../../lib/store";
import { HistoryRows } from "./HistoryRows";

/** The best rehearsal of the list (the list is newest first, the best is any entry). */
function bestOf(entries: HistoryEntry[]): HistoryEntry | undefined {
  return entries.reduce<HistoryEntry | undefined>(
    (best, entry) => (best === undefined || entry.score > best.score ? entry : best),
    undefined,
  );
}

/** "Histórico": the examiners' past score sheets, the rehearsals evaluated in this browser, newest first (spec 04 §7). */
export function HistoryScreen() {
  const [entries] = useState<HistoryEntry[]>(() => loadState().history);
  const best = bestOf(entries);
  return (
    <Board>
      <BoardHeader dateline="Prova prática SEDUC-CE 2026, seus ensaios" title="Seus ensaios" />
      <BoardBody>
        {best ? (
          <Dominant
            figure={<RollingNumber value={formatNumber(best.score, 2)} />}
            meaning={`Melhor nota de ${entries.length} ${entries.length === 1 ? "ensaio" : "ensaios"}: ${best.theme}, ${best.subject}, em ${formatDateTime(best.when)}.`}
          />
        ) : (
          <div className="history-empty">
            <p className="font-display text-heading font-semibold">Nenhum ensaio avaliado ainda.</p>
            <p className="text-muted">Faça o primeiro ensaio no Simulado: você dá a aula e recebe a nota.</p>
            <Link to="/simulado" className={buttonClass("primary", "w-fit")}>
              Ir para o Simulado
            </Link>
          </div>
        )}
        <p className="max-w-[65ch] text-body text-muted">
          Fica salvo só neste navegador. A meta é passar da mediana de 2018, {formatNumber(TARGET_SCORE, 1)}{" "}
          de 25.
        </p>
        {entries.length > 0 && (
          <>
            <Line />
            <HistoryRows entries={entries} />
          </>
        )}
      </BoardBody>
      <Ledge>Para um ensaio novo, vá ao Simulado. Os temas da prova estão na aba Temas.</Ledge>
    </Board>
  );
}

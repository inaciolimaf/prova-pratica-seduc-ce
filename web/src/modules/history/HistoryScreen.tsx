import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Empty } from "../../components/States";
import { Card, buttonClass } from "../../components/ui";
import { formatDateTime, formatNumber } from "../../lib/formatting";
import { scoreTone, TARGET_SCORE } from "../../lib/scoring";
import { loadState, type HistoryEntry } from "../../lib/store";

const TONE_CLASS = {
  good: "text-green",
  mid: "text-amber",
  low: "text-red",
} as const;

/** "Histórico": the rehearsals evaluated in this browser, newest first. */
export function HistoryScreen() {
  const [entries] = useState<HistoryEntry[]>(() => loadState().history);
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-[clamp(1.7rem,4.5vw,2.4rem)] font-extrabold tracking-tight">Seus ensaios</h1>
      <p className="max-w-[65ch] text-[1.08rem] text-muted">
        Fica salvo só neste navegador. A meta é passar da mediana de 2018, {formatNumber(TARGET_SCORE, 1)} de
        25.
      </p>
      {entries.length === 0 ? (
        <Empty title="Nenhum ensaio avaliado ainda.">
          <p>Faça o primeiro ensaio no Simulado: você dá a aula e recebe a nota.</p>
          <Link to="/simulado" className={buttonClass("primary", "mt-3")}>
            Ir para o Simulado
          </Link>
        </Empty>
      ) : (
        <ul className="flex flex-col gap-2">
          {entries.map((entry, index) => (
            <li key={`${entry.when}-${index}`}>
              <HistoryItem entry={entry} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function HistoryItem({ entry }: { entry: HistoryEntry }) {
  return (
    <Card className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-3.5">
      <div className="min-w-0">
        <time dateTime={entry.when} className="text-[0.86rem] text-muted">
          {formatDateTime(entry.when)}
        </time>
        <p className="font-semibold break-words">
          {entry.subject} · {entry.theme}
        </p>
        <p className="text-[0.86rem] text-muted">
          Pedagógica {formatNumber(entry.pedagogical, 2)} · Específica {formatNumber(entry.specific, 2)}
          {entry.focus && ` · Foco: ${entry.focus}`}
        </p>
      </div>
      <b className={`font-mono text-[1.25rem] ${TONE_CLASS[scoreTone(entry.score)]}`}>
        {formatNumber(entry.score, 2)}
      </b>
    </Card>
  );
}

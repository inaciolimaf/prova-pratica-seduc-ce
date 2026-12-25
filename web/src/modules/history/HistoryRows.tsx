import { AlertIcon } from "../../components/icons";
import { Handwritten } from "../../components/board";
import { formatDateTime, formatNumber } from "../../lib/formatting";
import { PASS_SCORE, scoreTone } from "../../lib/scoring";
import type { HistoryEntry } from "../../lib/store";

const TONE_CLASS = {
  good: "text-green",
  mid: "text-amber",
  low: "text-red",
} as const;

/** The list of saved rehearsals, newest first: each one a row with its date, theme, facts and score. */
export function HistoryRows({ entries }: { entries: HistoryEntry[] }) {
  return (
    <ol aria-label="Ensaios guardados" className="history-list">
      {entries.map((entry, index) => (
        <li key={`${entry.when}-${index}`} className="history-row">
          <div className="min-w-0">
            <time dateTime={entry.when} className="history-row-date">
              {formatDateTime(entry.when)}
            </time>
            <Handwritten as="span" className="history-row-theme">
              {entry.theme}
            </Handwritten>
            <p className="history-row-facts">
              {entry.subject}. Pedagógica {formatNumber(entry.pedagogical, 2)}, Específica{" "}
              {formatNumber(entry.specific, 2)}
              {entry.focus && `. Foco: ${entry.focus}`}
            </p>
          </div>
          <div className="history-row-end">
            <b className={`history-row-score tabular ${TONE_CLASS[scoreTone(entry.score)]}`}>
              {formatNumber(entry.score, 2)}
            </b>
            {entry.score < PASS_SCORE && (
              <Handwritten as="span" ink="panel" className="history-row-out">
                <AlertIcon className="size-4" aria-hidden />
                Eliminado
              </Handwritten>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}

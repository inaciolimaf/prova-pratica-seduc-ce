import { BoardRow } from "../../components/board";
import { CheckIcon } from "../../components/icons";
import type { DrillId } from "../../api/models";
import type { DrillRecord } from "../../lib/store";
import { DRILLS, lastResultText } from "./drills";

/** The four drills as rows: the chosen one is marked by its pressed state and the word "Escolhido", never colour alone. */
export function DrillChoice({
  drill,
  results,
  onChange,
}: {
  drill: DrillId;
  results: Partial<Record<DrillId, DrillRecord>>;
  onChange: (id: DrillId) => void;
}) {
  return (
    <ul className="drill-choice-list">
      {DRILLS.map((item, index) => {
        const chosen = drill === item.id;
        return (
          <BoardRow
            key={item.id}
            mark={
              <span className="drill-number tabular" aria-hidden>
                {index + 1}
              </span>
            }
            title={
              <button
                type="button"
                aria-pressed={chosen}
                className="drill-choice"
                onClick={() => onChange(item.id)}
              >
                {item.label}
              </button>
            }
            facts={`${item.minutes} min, ${lastResultText(results[item.id])}`}
            end={
              chosen ? (
                <span className="drill-chosen">
                  <CheckIcon className="size-4" />
                  Escolhido
                </span>
              ) : null
            }
          />
        );
      })}
    </ul>
  );
}

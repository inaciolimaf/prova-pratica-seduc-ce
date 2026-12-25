import { RollingNumber } from "../motion";
import { ClockIcon } from "../icons";

/**
 * The wall clock of the room: the time left of the lesson. Covered when the candidate chose to rehearse without it,
 * as in the real exam (no clock allowed); `warning` turns it to the clock's amber.
 */
export function WallClock({
  text,
  covered = false,
  warning = false,
  label = "Tempo restante",
}: {
  text: string;
  covered?: boolean;
  warning?: boolean;
  label?: string;
}) {
  if (covered) {
    return (
      <p className="wall-clock-covered" role="timer" aria-label={`${label}: oculto`}>
        <ClockIcon className="size-7" />
        relógio coberto
      </p>
    );
  }
  return (
    <p className="wall-clock" role="timer" aria-label={label} data-warning={warning ? "" : undefined}>
      <RollingNumber value={text} />
    </p>
  );
}

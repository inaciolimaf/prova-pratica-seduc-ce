import { formatClock } from "./timer";

/** The clock ticks every second, so only its end is announced: a live region on the ticking text would read it aloud. */
export function Countdown({ remaining }: { remaining: number | null }) {
  if (remaining === null) return null;
  if (remaining === 0) {
    return (
      <span role="status" className="clock-small">
        Tempo da arguição encerrado.
      </span>
    );
  }
  return <span className="clock-small">{`Arguição: ${formatClock(remaining)}`}</span>;
}

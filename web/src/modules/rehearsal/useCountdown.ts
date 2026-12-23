import { useCallback, useEffect, useRef, useState } from "react";
import { beep } from "../../lib/sound";
import { elapsedSince } from "./timer";

/**
 * The countdown of a questioning or a drill: `remaining` is null until `start()`, then counts down to zero. It beeps
 * once when the time is over by the clock. `stop()` ends it by hand: `remaining` freezes where it was, and no
 * beep follows; `start()` begins again from the full limit.
 */
export function useCountdown(limitSec: number): {
  remaining: number | null;
  start(): void;
  stop(): void;
} {
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [stoppedAt, setStoppedAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const doneRef = useRef(false);

  useEffect(() => {
    if (startedAt === null || stoppedAt !== null) return undefined;
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [startedAt, stoppedAt]);

  const reference = stoppedAt ?? now;
  const remaining = startedAt === null ? null : Math.max(0, limitSec - elapsedSince(startedAt, reference));
  const isOver = remaining === 0;

  useEffect(() => {
    if (!isOver || stoppedAt !== null || doneRef.current) return;
    doneRef.current = true;
    beep(440, 400);
  }, [isOver, stoppedAt]);

  const start = useCallback(() => {
    const instant = Date.now();
    doneRef.current = false;
    setNow(instant);
    setStoppedAt(null);
    setStartedAt(instant);
  }, []);

  const stop = useCallback(() => {
    setStoppedAt((current) => current ?? Date.now());
  }, []);

  return { remaining, start, stop };
}

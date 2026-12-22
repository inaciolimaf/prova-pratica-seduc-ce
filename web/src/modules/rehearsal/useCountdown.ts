import { useCallback, useEffect, useRef, useState } from "react";
import { beep } from "../../lib/sound";
import { elapsedSince } from "./timer";

/**
 * The 5 minutes of the questioning: `remaining` is null until `start()`, then counts down to zero. It beeps once
 * when the time is over and calls `onDone`.
 */
export function useCountdown(
  limitSec: number,
  onDone: () => void,
): {
  remaining: number | null;
  start(): void;
} {
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const doneRef = useRef(false);
  const latest = useRef(onDone);
  useEffect(() => {
    latest.current = onDone;
  });

  useEffect(() => {
    if (startedAt === null) return undefined;
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [startedAt]);

  const remaining = startedAt === null ? null : Math.max(0, limitSec - elapsedSince(startedAt, now));
  const isOver = remaining === 0;

  useEffect(() => {
    if (!isOver || doneRef.current) return;
    doneRef.current = true;
    beep(440, 400);
    latest.current();
  }, [isOver]);

  const start = useCallback(() => {
    const instant = Date.now();
    doneRef.current = false;
    setNow(instant);
    setStartedAt(instant);
  }, []);

  return { remaining, start };
}

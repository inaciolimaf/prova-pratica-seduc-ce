/** The motion tokens of `src/styles.css` in milliseconds, for code that waits on an animation. */
export const DURATION = { fast: 160, base: 260, slow: 420, reward: 800 } as const;

/** Whether the person asked for less motion. jsdom has no `matchMedia`, which counts as "no preference". */
export function reducedMotion(): boolean {
  return typeof window !== "undefined" && typeof window.matchMedia === "function"
    ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
    : false;
}

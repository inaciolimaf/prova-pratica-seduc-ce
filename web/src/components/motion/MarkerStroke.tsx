/** The strokes a marker draws: each path is drawn once, in `pathLength` units (no `vector-effect`, it breaks dashes). */
const PATHS = {
  tick: { viewBox: "0 0 24 24", d: "M4.5 12.5l4.6 4.6L19.5 6.8" },
  circle: {
    viewBox: "0 0 48 48",
    d: "M30 5.5C17 3.5 5 11 5.5 24.5 6 37 17.5 44 29 42 40 40 45 30 42.5 19 40.5 10.5 33 6 24.5 6.5",
  },
  underline: { viewBox: "0 0 200 12", d: "M3 8.5C40 4 90 3.5 130 5c25 1 45 2.5 67 1.5" },
} as const;

export type StrokeShape = keyof typeof PATHS;

/**
 * A marker drawing a tick, a circle or an underline (spec 04 §6). It draws when it mounts: give it a `key` that
 * changes to draw it again. Under reduced motion it is simply there.
 */
export function MarkerStroke({
  shape,
  className = "",
  strokeWidth,
}: {
  shape: StrokeShape;
  className?: string;
  strokeWidth?: number;
}) {
  const { viewBox, d } = PATHS[shape];
  return (
    <svg
      aria-hidden
      viewBox={viewBox}
      preserveAspectRatio={shape === "underline" ? "none" : undefined}
      className={`marker-stroke ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth ?? (shape === "underline" ? 4 : 2.4)}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={d} pathLength={1} />
    </svg>
  );
}

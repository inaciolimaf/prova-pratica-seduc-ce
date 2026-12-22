import type { ReactNode } from "react";

const TONE = {
  amber: "border-amber bg-amber-soft",
  red: "border-red bg-red-soft",
  green: "border-green bg-green-soft",
} as const;

/** A note with a coloured left edge: amber for a caution, red for a risk, green for a next step. */
export function Note({ tone = "amber", children }: { tone?: keyof typeof TONE; children: ReactNode }) {
  return <div className={`rounded-r-lg border-l-4 px-3.5 py-3 text-[0.95rem] ${TONE[tone]}`}>{children}</div>;
}

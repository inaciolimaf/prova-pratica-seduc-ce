import type { ReactNode } from "react";

export const TH =
  "border-b border-line px-3 py-2 text-left align-top text-[0.78rem] font-bold tracking-wider text-muted uppercase";
export const TD = "border-b border-line px-3 py-2 text-left align-top last:border-b-0";
/** Figures are compared down a column: monospace with tabular digits, right aligned. */
export const NUM = "whitespace-nowrap text-right font-mono tabular-nums";

/** A table in a bordered box that scrolls by itself on a narrow screen (never the page). */
export function Table({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-line bg-board">
      <table aria-label={label} className="w-full border-collapse text-[0.94rem]">
        {children}
      </table>
    </div>
  );
}

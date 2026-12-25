import type { ReactNode } from "react";

export const TH =
  "border-b border-line px-3 py-2 text-left align-top text-[0.88rem] font-semibold text-muted";
export const TD = "border-b border-line px-3 py-2 text-left align-top last:border-b-0";
/** A cell with an e-mail or another long word: it breaks at the `<wbr>` points the caller adds, and only inside a word too long for the column. */
export const TD_WRAP = `${TD} break-words [overflow-wrap:anywhere]`;
/** A whole cell of figures (padding and rule included): compared down a column, so monospace, tabular, right aligned. */
export const NUM =
  "border-b border-line px-3 py-2 align-top last:border-b-0 whitespace-nowrap text-right font-display tabular-nums";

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

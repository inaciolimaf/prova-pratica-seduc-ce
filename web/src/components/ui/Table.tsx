import type { ReactNode } from "react";

export const TH = "border-b border-line px-3 py-2 text-left align-top text-small font-semibold text-muted";
export const TD = "border-b border-line px-3 py-2 text-left align-top last:border-b-0";
/** A cell with an e-mail or another long word: it breaks at the `<wbr>` points the caller adds, and only inside a word too long for the column. */
export const TD_WRAP = `${TD} break-words [overflow-wrap:anywhere]`;
/** A whole cell of figures (padding and rule included): compared down a column, so monospace, tabular, right aligned. */
export const NUM =
  "border-b border-line px-3 py-2 align-top last:border-b-0 whitespace-nowrap text-right font-display tabular-nums";

/**
 * A table ruled on the board: a strong line over its head and hairlines between rows, no box around it (spec 04 §2).
 * It scrolls by itself on a narrow screen, never the page.
 */
export function Table({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="overflow-x-auto border-t-2 border-ink/70">
      <table aria-label={label} className="w-full border-collapse text-[0.95rem]">
        {children}
      </table>
    </div>
  );
}

/** The only place that formats numbers for the screen (eslint blocks `toLocaleString` elsewhere). */

/** `21.3` → `21,3`; `decimals` fixes the digits (default: as they are, at most two). */
export function formatNumber(value: number, decimals?: number): string {
  if (decimals === undefined) {
    return value.toLocaleString("pt-BR", { maximumFractionDigits: 2 });
  }
  return value.toLocaleString("pt-BR", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

/** `0.052` → `5,2%`. */
export function formatPercent(ratio: number): string {
  return `${formatNumber(ratio * 100, 1)}%`;
}

/** `2026-12-22T14:05:00Z` → `22/12/2026, 14:05`. */
export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** The model is asked for plain text but sometimes answers in markdown; drop bold marks and heading hashes. */
export function plainText(text: string): string {
  return text.replace(/\*\*|__/g, "").replace(/^#{1,6}\s+/gm, "");
}

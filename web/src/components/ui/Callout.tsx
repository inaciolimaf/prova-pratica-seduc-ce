import type { HTMLAttributes } from "react";

export type CalloutTone = "amber" | "red" | "green";

const BOX: Record<CalloutTone, string> = {
  amber: "border-amber bg-amber-soft",
  red: "border-red bg-red-soft",
  green: "border-green bg-green-soft",
};

const ICON: Record<CalloutTone, string> = {
  amber: "text-amber",
  red: "text-red",
  green: "text-green",
};

/**
 * A message box: a full 1 px border in the tone, a tint and a leading icon. It never has a coloured bar down one
 * side (a generated-UI tell, see `frontend-standard/references/identity.md`); `tests/components/ui-guards.test.ts`
 * keeps the bar out of these components.
 */
export function Callout({
  tone = "amber",
  className = "",
  children,
  ...rest
}: HTMLAttributes<HTMLDivElement> & { tone?: CalloutTone }) {
  return (
    <div
      className={`flex gap-3 rounded-lg border px-3.5 py-3 text-[0.95rem] text-ink ${BOX[tone]} ${className}`}
      {...rest}
    >
      <svg
        aria-hidden
        viewBox="0 0 24 24"
        className={`mt-0.5 size-5 shrink-0 ${ICON[tone]}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
      >
        <circle cx="12" cy="12" r="9.5" />
        <path d="M12 7.5v5.5M12 16.5h.01" />
      </svg>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

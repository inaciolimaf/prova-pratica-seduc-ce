import type { HTMLAttributes } from "react";

/** The class of a surface, for a section that is not a `<div>`. */
export const CARD_CLASS = "rounded-xl border border-line bg-board p-4 sm:p-5";

/** A panel of the legacy look: the board colour, one border, one radius. */
export function Card({ className = "", ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={`${CARD_CLASS} ${className}`} {...rest} />;
}

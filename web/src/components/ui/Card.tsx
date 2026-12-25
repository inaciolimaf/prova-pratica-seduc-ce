import type { HTMLAttributes } from "react";

/** The class of a surface, for a section that is not a `<div>`. */
export const CARD_CLASS = "rounded-xl border border-line bg-board p-4 sm:p-5";

/**
 * A floating surface (a dialog, a menu, the drawer): never a screen's box. A screen is one `Board`
 * (`src/components/board`, spec 04 §2); eslint and `tests/skeleton.test.ts` keep `Card` out of `modules/`.
 */
export function Card({ className = "", ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={`${CARD_CLASS} ${className}`} {...rest} />;
}

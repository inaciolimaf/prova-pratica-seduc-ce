import type { ReactNode } from "react";
import { MarkerStroke } from "../motion";

/**
 * The dominant element of a screen (frontend-standard, ceiling.md item 3): one figure or phrase at the largest size,
 * underlined by a marker stroke, with what it means beside it and room for the main action under it. `hand` writes
 * it in marker (a value the candidate wrote, like her theme) instead of the display face.
 */
export function Dominant({
  figure,
  meaning,
  hand = false,
  children,
}: {
  figure: ReactNode;
  meaning?: ReactNode;
  hand?: boolean;
  children?: ReactNode;
}) {
  return (
    <div className="dominant">
      <p className="dominant-figure" data-hand={hand ? "" : undefined}>
        {figure}
        <MarkerStroke shape="underline" className="dominant-underline" />
      </p>
      {meaning && <p className="max-w-[60ch] text-body">{meaning}</p>}
      {children}
    </div>
  );
}

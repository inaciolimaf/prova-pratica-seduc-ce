import type { ReactNode } from "react";

/** A magnet sheet put on the board: a short settle when content arrives (a generated text, a result). */
export function Snap({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`snap-in ${className}`}>{children}</div>;
}

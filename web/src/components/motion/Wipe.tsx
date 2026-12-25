import type { ReactNode } from "react";

/**
 * The eraser passing: when `version` changes, the old writing goes and the new one is written in its place with a
 * short fade and slide. Same content, same `version`: nothing moves.
 */
export function Wipe({
  version,
  children,
  className = "",
}: {
  version: string | number;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div key={version} className={`wipe-in ${className}`}>
      {children}
    </div>
  );
}

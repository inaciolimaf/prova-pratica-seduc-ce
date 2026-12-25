import type { ReactNode } from "react";

/** Who wrote a value: the candidate (blue marker), the examiners (red marker) or the app (black, a printed fact). */
export type Ink = "candidate" | "panel" | "print";

/** A value written on the board: its label in type, the value in marker handwriting over a marker line. */
export function Written({
  label,
  children,
  ink = "candidate",
}: {
  label: ReactNode;
  children: ReactNode;
  ink?: Ink;
}) {
  return (
    <span className="written" data-ink={ink}>
      <span className="written-label">{label}</span>
      <span className="written-value">{children}</span>
    </span>
  );
}

/** A phrase written by hand on the board: the candidate's theme, the examiners' note. */
export function Handwritten({
  children,
  ink = "candidate",
  as: Tag = "p",
  className = "",
}: {
  children: ReactNode;
  ink?: Exclude<Ink, "print">;
  as?: "p" | "span" | "h2" | "h3";
  className?: string;
}) {
  return (
    <Tag className={`handwritten ${className}`} data-ink={ink}>
      {children}
    </Tag>
  );
}

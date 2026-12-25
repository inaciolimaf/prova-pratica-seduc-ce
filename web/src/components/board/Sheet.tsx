import type { HTMLAttributes, ReactNode } from "react";

/** The colour of the magnet; it says nothing but which sheet is which on a board with several. */
export type MagnetColour = "red" | "blue" | "green";

/**
 * A paper document held on the board by a magnet (the barema, the plan handed to the panel, a generated study
 * guide). `snap` plays the magnet's settle when the sheet arrives (a generated text, a result).
 */
export function Sheet({
  title,
  titleId,
  foot,
  magnet = "red",
  snap = false,
  children,
  className = "",
  ...rest
}: Omit<HTMLAttributes<HTMLElement>, "title"> & {
  title?: ReactNode;
  titleId?: string;
  foot?: ReactNode;
  magnet?: MagnetColour;
  snap?: boolean;
}) {
  return (
    <section
      className={`sheet ${snap ? "snap-in" : ""} ${className}`}
      data-magnet={magnet}
      aria-labelledby={title && titleId ? titleId : undefined}
      {...rest}
    >
      <span className="sheet-magnet" aria-hidden />
      {title && (
        <h2 id={titleId} className="sheet-title">
          {title}
        </h2>
      )}
      {children}
      {foot && <footer className="sheet-foot">{foot}</footer>}
    </section>
  );
}

import type { HTMLAttributes, ReactNode } from "react";
import { MarkerIcon } from "../icons";

/**
 * The route's one board on the wall (spec 04 §2). Secondary information goes inside it (an area, a sheet, the
 * ledge), never into a box beside it. `data-board` is what the whole-screen tests count: a route renders one.
 */
export function Board({ className = "", children, ...rest }: HTMLAttributes<HTMLElement>) {
  return (
    <article data-board="" className={`board ${className}`} {...rest}>
      {children}
    </article>
  );
}

/** The writing area of the board, between its header and its ledge. */
export function BoardBody({ className = "", ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={`board-body ${className}`} {...rest} />;
}

/**
 * The top of the board: the corner line a teacher writes first, the title (the screen's only `h1`), and a row of
 * written facts.
 */
export function BoardHeader({
  dateline,
  title,
  facts,
  children,
}: {
  dateline?: ReactNode;
  title: ReactNode;
  facts?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="board-header">
      {dateline && <p className="board-dateline">{dateline}</p>}
      <h1 className="board-title">{title}</h1>
      {facts && <div className="board-facts">{facts}</div>}
      {children}
    </header>
  );
}

/** The marker ledge at the foot of the board: instructions and secondary actions, written as a sentence. */
export function Ledge({ children }: { children?: ReactNode }) {
  return (
    <footer className="ledge">
      <div className="ledge-text">{children}</div>
      <span className="ledge-markers" aria-hidden>
        <MarkerIcon className="size-5 text-ink" />
        <MarkerIcon className="size-5 text-marker" />
        <MarkerIcon className="size-5 text-red" />
        <MarkerIcon className="size-5 text-go" />
      </span>
    </footer>
  );
}

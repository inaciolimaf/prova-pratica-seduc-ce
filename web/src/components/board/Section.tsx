import type { HTMLAttributes, ReactNode } from "react";

/** A part of the board with its heading: separated by space, never put in a box. */
export function BoardSection({
  title,
  titleId,
  children,
  className = "",
  ...rest
}: Omit<HTMLAttributes<HTMLElement>, "title"> & { title?: ReactNode; titleId?: string }) {
  return (
    <section
      className={`board-section ${className}`}
      aria-labelledby={title && titleId ? titleId : undefined}
      {...rest}
    >
      {title && (
        <h2 id={titleId} className="board-section-title">
          {title}
        </h2>
      )}
      {children}
    </section>
  );
}

/** A row of a list on the board: a mark (number, ball, tick), the title with its facts, the figure or action. */
export function BoardRow({
  mark,
  title,
  facts,
  end,
  as: Tag = "li",
}: {
  mark?: ReactNode;
  title: ReactNode;
  facts?: ReactNode;
  end?: ReactNode;
  as?: "li" | "div";
}) {
  return (
    <Tag className="board-row">
      <span className="flex min-w-6 justify-center">{mark}</span>
      <span className="min-w-0">
        <span className="board-row-title block">{title}</span>
        {facts && <span className="board-row-facts block">{facts}</span>}
      </span>
      <span className="board-row-end">{end}</span>
    </Tag>
  );
}

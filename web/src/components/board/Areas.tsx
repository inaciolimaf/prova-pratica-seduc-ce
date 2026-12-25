import { Children, type HTMLAttributes, type ReactNode } from "react";

/** The board in two or three areas split by dashed marker lines; one column on the phone. */
export function Areas({ children, className = "", ...rest }: HTMLAttributes<HTMLDivElement>) {
  const count = Children.toArray(children).filter(Boolean).length;
  return (
    <div className={`areas ${className}`} data-count={count} {...rest}>
      {children}
    </div>
  );
}

/** One area of the board, with an optional small title in type. */
export function Area({ title, children }: { title?: ReactNode; children: ReactNode }) {
  return (
    <section className="min-w-0">
      {title && <h2 className="area-title">{title}</h2>}
      {children}
    </section>
  );
}

import type { ReactNode } from "react";

/** A part of a generated text: a heading in type and its text, set apart from the next part by a line. */
export function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="topic-part">
      <h3 className="topic-part-title">{title}</h3>
      {children}
    </section>
  );
}

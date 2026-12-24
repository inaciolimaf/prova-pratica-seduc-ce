import type { ReactNode } from "react";
/** A titled block of a topic page: one heading and its text, set apart by a hairline rather than a card. */
export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 border-t border-line pt-5 first:border-t-0 first:pt-0">
      <h2 className="text-[1.2rem] font-extrabold">{title}</h2>
      {children}
    </section>
  );
}

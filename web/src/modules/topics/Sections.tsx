import type { ReactNode } from "react";
import { CARD_CLASS } from "../../components/ui";

/** A titled block of a topic page: one heading and its text, in the card of the legacy look. */
export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={`${CARD_CLASS} flex flex-col gap-3`}>
      <h2 className="text-[1.2rem] font-extrabold">{title}</h2>
      {children}
    </section>
  );
}

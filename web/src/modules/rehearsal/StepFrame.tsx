import type { ReactNode } from "react";
import { CARD_CLASS } from "../../components/ui";

/** One step of the rehearsal: its number, its title and what it holds (legacy "step" blocks). */
export function StepFrame({
  number,
  title,
  aside,
  children,
}: {
  number: number;
  title: string;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className={`${CARD_CLASS} flex flex-col gap-3.5`}>
      <header className="flex flex-wrap items-baseline gap-2.5">
        <span className="font-mono text-[0.9rem] font-bold text-marker">{number}</span>
        <h2 className="text-[1.15rem] font-semibold">{title}</h2>
        {aside && <span className="text-[0.86rem] text-muted">{aside}</span>}
      </header>
      {children}
    </section>
  );
}

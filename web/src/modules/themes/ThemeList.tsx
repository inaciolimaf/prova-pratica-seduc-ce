import { Link } from "@tanstack/react-router";
import type { Subject, TopicKind } from "../../api/models";

/** The 2018 themes (numbered, as drawn in 2018) and the 2026 syllabus topics. Each topic starts a rehearsal. */
export function ThemeList({
  subject,
  onRehearse,
}: {
  subject: Subject;
  onRehearse: (subject: string, label: string, theme: string) => void;
}) {
  return (
    <>
      <h2 className="mt-6 text-[1.4rem] font-extrabold">Os 10 temas de 2018</h2>
      {subject.themes2018.length === 0 ? (
        <p className="text-[1rem] text-muted">Em 2018 não houve AEE. Use os tópicos do programa de 2026.</p>
      ) : (
        <TopicList
          items={subject.themes2018}
          kind="t2018"
          label={(index) => `Tema ${index + 1} (2018)`}
          subject={subject.name}
          onRehearse={onRehearse}
        />
      )}
      <h2 className="mt-6 text-[1.4rem] font-extrabold">Programa de Conhecimentos Específicos 2026</h2>
      <p className="text-[1rem] text-muted">Em 2026, os temas saem destes tópicos do programa.</p>
      <TopicList
        items={subject.syllabus2026}
        kind="p2026"
        label={(index) => `Tópico ${index + 1} do programa 2026`}
        subject={subject.name}
        onRehearse={onRehearse}
      />
    </>
  );
}

/** One row per topic: the topic is the main action (a row button, "Ensaiar"); "Estudar" and "Aula modelo" are quiet links. */
function TopicList({
  items,
  kind,
  label,
  subject,
  onRehearse,
}: {
  items: string[];
  kind: TopicKind;
  label: (index: number) => string;
  subject: string;
  onRehearse: (subject: string, label: string, theme: string) => void;
}) {
  return (
    <ol className="flex flex-col divide-y divide-line border-t border-line pl-0">
      {items.map((item, index) => (
        <li key={`${index}-${item}`} className="flex flex-col gap-1 py-2">
          <button
            type="button"
            aria-label={`Ensaiar: ${label(index)}`}
            onClick={() => onRehearse(subject, label(index), item)}
            className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-md px-2 py-2 text-left text-ink hover:bg-marker-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            <span className="min-w-0 font-semibold break-words">{item}</span>
            <span className="shrink-0 text-[0.9rem] font-bold text-marker">Ensaiar</span>
          </button>
          <span className="flex flex-wrap gap-x-5 gap-y-1 px-2 text-[0.92rem]">
            <Link
              to="/temas/$subject/$kind/$index"
              params={{ subject, kind, index: String(index) }}
              search={{ view: "estudo" }}
              aria-label={`Estudar: ${label(index)}`}
              className="inline-flex min-h-9 items-center text-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              Estudar
            </Link>
            <Link
              to="/temas/$subject/$kind/$index"
              params={{ subject, kind, index: String(index) }}
              search={{ view: "aula" }}
              aria-label={`Aula modelo: ${label(index)}`}
              className="inline-flex min-h-9 items-center text-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              Aula modelo
            </Link>
          </span>
        </li>
      ))}
    </ol>
  );
}

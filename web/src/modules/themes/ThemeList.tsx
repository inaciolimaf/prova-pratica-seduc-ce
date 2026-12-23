import { Link } from "@tanstack/react-router";
import type { TopicKind } from "../../api/models";
import type { Subject } from "../../api/models";
import { Button, buttonClass } from "../../components/ui";

/** The 2018 themes (numbered, as drawn in 2018) and the 2026 syllabus topics, each with "Ensaiar". */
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
        <p className="text-[0.86rem] text-muted">
          Em 2018 não houve AEE. Use os tópicos do programa de 2026.
        </p>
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
      <p className="text-[0.86rem] text-muted">
        Os temas sorteados em 2026 serão baseados nestes tópicos (subitem 13.2 do edital).
      </p>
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
    <ol className="flex flex-col gap-2 pl-6">
      {items.map((item, index) => (
        <li key={`${index}-${item}`} className="pl-1">
          <span>{item}</span>{" "}
          <span className="mt-1 inline-flex flex-wrap gap-2 sm:mt-0 sm:ml-2">
            <Link
              to="/temas/$subject/$kind/$index"
              params={{ subject, kind, index: String(index) }}
              search={{ view: "estudo" }}
              aria-label={`Estudar: ${label(index)}`}
              className={buttonClass("outline", "min-h-8 px-2.5 py-1 text-[0.8rem]")}
            >
              Estudar
            </Link>
            <Link
              to="/temas/$subject/$kind/$index"
              params={{ subject, kind, index: String(index) }}
              search={{ view: "aula" }}
              aria-label={`Aula modelo: ${label(index)}`}
              className={buttonClass("outline", "min-h-8 px-2.5 py-1 text-[0.8rem]")}
            >
              Aula modelo
            </Link>
            <Button
              variant="outline"
              className="min-h-8 px-2.5 py-1 text-[0.8rem]"
              aria-label={`Ensaiar: ${label(index)}`}
              onClick={() => onRehearse(subject, label(index), item)}
            >
              Ensaiar
            </Button>
          </span>
        </li>
      ))}
    </ol>
  );
}

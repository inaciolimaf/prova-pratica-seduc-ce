import { Link } from "@tanstack/react-router";
import type { Subject, TopicKind } from "../../api/models";
import { BoardSection, DrawBall, Line } from "../../components/board";
import { PlayIcon } from "../../components/icons";

type Rehearse = (subject: string, label: string, theme: string) => void;

/** The 2018 themes on their draw balls (numbered as drawn in 2018), then the 2026 syllabus topics. */
export function ThemeList({ subject, onRehearse }: { subject: Subject; onRehearse: Rehearse }) {
  return (
    <>
      <BoardSection title="Os 10 temas de 2018" titleId="temas-2018">
        {subject.themes2018.length === 0 ? (
          <p className="text-muted">Em 2018 não houve AEE. Use os tópicos do programa de 2026.</p>
        ) : (
          <TopicList
            items={subject.themes2018}
            kind="t2018"
            label={(index) => `Tema ${index + 1} (2018)`}
            subject={subject.name}
            onRehearse={onRehearse}
          />
        )}
      </BoardSection>
      <Line />
      <BoardSection title="Programa de Conhecimentos Específicos 2026" titleId="programa-2026">
        <p className="text-muted">Em 2026, os temas saem destes tópicos do programa.</p>
        <TopicList
          items={subject.syllabus2026}
          kind="p2026"
          label={(index) => `Tópico ${index + 1} do programa 2026`}
          subject={subject.name}
          onRehearse={onRehearse}
        />
      </BoardSection>
    </>
  );
}

/**
 * One row per topic. The topic itself is the row's action ("Ensaiar"); "Estudar" and "Aula modelo" are quiet links
 * on the line under it. A 2018 theme hangs from its draw ball; a 2026 topic carries its place in the syllabus.
 */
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
  onRehearse: Rehearse;
}) {
  return (
    <ol className="themes-list">
      {items.map((item, index) => (
        <li key={`${index}-${item}`} className="themes-row">
          <span className="themes-row-mark">
            {kind === "t2018" ? (
              <DrawBall number={index + 1} />
            ) : (
              <span className="themes-row-number tabular" aria-hidden>
                {index + 1}
              </span>
            )}
          </span>
          <button
            type="button"
            aria-label={`Ensaiar: ${label(index)}`}
            onClick={() => onRehearse(subject, label(index), item)}
            className="themes-row-action"
          >
            <span className="themes-row-title">{item}</span>
            <span className="themes-row-go">
              <PlayIcon className="size-4" />
              Ensaiar
            </span>
          </button>
          <span className="themes-row-links">
            <Link
              to="/temas/$subject/$kind/$index"
              params={{ subject, kind, index: String(index) }}
              search={{ view: "estudo" }}
              aria-label={`Estudar: ${label(index)}`}
              className="themes-row-link"
            >
              Estudar
            </Link>
            <Link
              to="/temas/$subject/$kind/$index"
              params={{ subject, kind, index: String(index) }}
              search={{ view: "aula" }}
              aria-label={`Aula modelo: ${label(index)}`}
              className="themes-row-link"
            >
              Aula modelo
            </Link>
          </span>
        </li>
      ))}
    </ol>
  );
}

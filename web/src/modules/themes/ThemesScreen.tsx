import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchSubjects, subjectsKey } from "../../api/catalog";
import type { Subject } from "../../api/models";
import { Areas, Board, BoardBody, BoardHeader, Dominant, Ledge, Line } from "../../components/board";
import { Empty, ErrorView, SkeletonRows } from "../../components/States";
import { Button, SelectField } from "../../components/ui";
import { themeReplacesWork } from "../../lib/handoff";
import { loadState, saveState } from "../../lib/store";
import { THEME_ASK, useHandover } from "../rehearsal";
import { ThemeList } from "./ThemeList";

type Rehearse = (subject: string, label: string, theme: string) => void;

/**
 * "Temas": the draw of the exam (spec 04 §7). The subject is written on the board as the dominant element, the ten
 * 2018 themes hang from their draw balls and the 2026 syllabus follows; each topic is one click from the rehearsal.
 */
export function ThemesScreen() {
  const [subject, setSubject] = useState(() => loadState().subject);
  const query = useQuery({ queryKey: subjectsKey, queryFn: fetchSubjects });
  const { handOver, dialog } = useHandover();
  const rehearse: Rehearse = (subjectName, label, theme) =>
    handOver(
      { subject: subjectName, themeLabel: label, theme },
      themeReplacesWork(loadState(), theme),
      THEME_ASK,
    );
  const changeSubject = (name: string) => {
    setSubject(name);
    saveState({ ...loadState(), subject: name });
  };

  return (
    <Board>
      <BoardHeader dateline="Prova prática SEDUC-CE 2026, banco de temas" title="Temas por disciplina" />
      <BoardBody>
        {query.isPending && <SkeletonRows rows={5} label="Carregando as disciplinas…" />}
        {query.isError && <ErrorView error={query.error} onRetry={() => void query.refetch()} />}
        {query.data && query.data.length === 0 && (
          <Empty title="Nenhuma disciplina cadastrada.">
            <p>As disciplinas ainda não chegaram do servidor. Tente de novo em alguns instantes.</p>
            <Button className="mt-3" onClick={() => void query.refetch()}>
              Tentar de novo
            </Button>
          </Empty>
        )}
        {query.data && query.data.length > 0 && (
          <SubjectView
            subjects={query.data}
            subject={subject}
            onChange={changeSubject}
            onRehearse={rehearse}
          />
        )}
      </BoardBody>
      <Ledge>
        “Ensaiar” leva o tema para o Simulado. “Estudar” e “Aula modelo” abrem a explicação do tema e uma aula
        de exemplo, preparadas pela IA na primeira vez que alguém pede.
      </Ledge>
      {dialog}
    </Board>
  );
}

function SubjectView({
  subjects,
  subject,
  onChange,
  onRehearse,
}: {
  subjects: Subject[];
  subject: string;
  onChange: (name: string) => void;
  onRehearse: Rehearse;
}) {
  const current = subjects.find((item) => item.name === subject) ?? subjects[0];
  if (!current) return null;
  const drawn = current.themes2018.length;
  const meaning =
    drawn > 0
      ? `Em 2018 o tema saiu de um sorteio de 1 a 10. Em 2026 ele sai dos ${current.syllabus2026.length} tópicos do programa.`
      : `Em 2026 o tema sai dos ${current.syllabus2026.length} tópicos do programa.`;
  return (
    <>
      <Areas>
        <Dominant figure={current.name} meaning={meaning} hand />
        <div className="themes-subject-picker">
          <SelectField
            label="Disciplina"
            value={current.name}
            onChange={(event) => onChange(event.target.value)}
          >
            {subjects.map((item) => (
              <option key={item.name} value={item.name}>
                {item.name}
              </option>
            ))}
          </SelectField>
        </div>
      </Areas>
      <Line weight="strong" />
      <ThemeList subject={current} onRehearse={onRehearse} />
    </>
  );
}

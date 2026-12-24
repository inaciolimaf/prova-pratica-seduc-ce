import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchSubjects, subjectsKey } from "../../api/catalog";
import type { Subject } from "../../api/models";
import { Empty, QueryView } from "../../components/States";
import { Button, SelectField } from "../../components/ui";
import { themeReplacesWork } from "../../lib/handoff";
import { loadState, saveState } from "../../lib/store";
import { THEME_ASK, useHandover } from "../rehearsal";
import { ThemeList } from "./ThemeList";

/** "Temas": the themes of 2018 and the syllabus of 2026 for each subject, one click from the rehearsal. */
export function ThemesScreen() {
  const [subject, setSubject] = useState(() => loadState().subject);
  const query = useQuery({ queryKey: subjectsKey, queryFn: fetchSubjects });
  const { handOver, dialog } = useHandover();
  const rehearse = (subjectName: string, label: string, theme: string) =>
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
    <div className="flex flex-col gap-4">
      <h1 className="text-[clamp(1.7rem,4.5vw,2.4rem)] font-extrabold tracking-tight">
        Temas por disciplina
      </h1>
      <p className="max-w-[65ch] text-[1.08rem] text-muted">
        Em 2018 cada disciplina teve 10 temas, sorteados por número de 1 a 10. Os temas de 2026 vão sair do
        programa abaixo.
      </p>
      <QueryView query={query}>
        {(subjects) =>
          subjects.length === 0 ? (
            <Empty title="Nenhuma disciplina cadastrada.">
              <p>As disciplinas ainda não chegaram do servidor. Tente de novo em alguns instantes.</p>
              <Button className="mt-3" onClick={() => void query.refetch()}>
                Tentar de novo
              </Button>
            </Empty>
          ) : (
            <SubjectView
              subjects={subjects}
              subject={subject}
              onChange={changeSubject}
              onRehearse={rehearse}
            />
          )
        }
      </QueryView>
      {dialog}
    </div>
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
  onRehearse: (subject: string, label: string, theme: string) => void;
}) {
  const current = subjects.find((item) => item.name === subject) ?? subjects[0];
  if (!current) return null;
  return (
    <>
      <SelectField label="Disciplina" value={current.name} onChange={(event) => onChange(event.target.value)}>
        {subjects.map((item) => (
          <option key={item.name} value={item.name}>
            {item.name}
          </option>
        ))}
      </SelectField>
      <ThemeList subject={current} onRehearse={onRehearse} />
    </>
  );
}

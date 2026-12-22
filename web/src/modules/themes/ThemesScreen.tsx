import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchSubjects, subjectsKey } from "../../api/catalog";
import type { Subject } from "../../api/models";
import { Empty, QueryView } from "../../components/States";
import { SelectField } from "../../components/ui";
import { loadState, saveState } from "../../lib/store";
import { ThemeList } from "./ThemeList";
import { useRehearse } from "./useRehearse";

/** "Temas": the themes of 2018 and the syllabus of 2026 for each subject, one click from the rehearsal. */
export function ThemesScreen() {
  const [subject, setSubject] = useState(() => loadState().subject);
  const query = useQuery({ queryKey: subjectsKey, queryFn: fetchSubjects });
  const rehearse = useRehearse();

  const changeSubject = (name: string) => {
    setSubject(name);
    saveState({ ...loadState(), subject: name });
  };

  return (
    <div className="flex flex-col gap-4">
      <span className="text-[0.74rem] font-bold tracking-[0.09em] text-muted uppercase">Banco de temas</span>
      <h1 className="text-[clamp(1.7rem,4.5vw,2.4rem)] font-extrabold tracking-tight">
        Temas por disciplina
      </h1>
      <p className="max-w-[65ch] text-[1.08rem] text-muted">
        Em 2018 cada disciplina teve 10 temas, sorteados por número de 1 a 10. Os temas de 2026 vão sair do
        programa abaixo.
      </p>
      <QueryView query={query}>
        {(subjects) => (
          <SubjectView subjects={subjects} subject={subject} onChange={changeSubject} onRehearse={rehearse} />
        )}
      </QueryView>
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
  if (!current) return <Empty title="Nenhuma disciplina cadastrada." />;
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

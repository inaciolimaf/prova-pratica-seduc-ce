import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchSubjects, subjectsKey } from "../../api/catalog";
import type { Subject } from "../../api/models";
import { Empty, Loading, QueryView } from "../../components/States";
import { Button, SelectField, TextAreaField, TextField } from "../../components/ui";
import { draw } from "./draw";
import type { RehearsalSession } from "./useRehearsalSession";
import { StepFrame } from "./StepFrame";

/** Step 1: the subject, the draw of a theme (2018 or 2026), the theme text and the candidate's cut. */
export function ThemeStep({ session }: { session: RehearsalSession }) {
  const subjects = useQuery({ queryKey: subjectsKey, queryFn: fetchSubjects });
  return (
    <StepFrame number={1} title="Sorteio do tema">
      <QueryView query={subjects} loading={<Loading text="Carregando disciplinas…" />}>
        {(list) => <ThemeFields list={list} session={session} />}
      </QueryView>
    </StepFrame>
  );
}

function ThemeFields({ list, session }: { list: Subject[]; session: RehearsalSession }) {
  const { state, update } = session;
  const known = list.find((item) => item.name === state.subject);
  // A subject saved in an older copy, or removed from the catalogue: the first one of the list takes its place.
  const first = list[0];
  useEffect(() => {
    if (!known && first) update({ subject: first.name, themeLabel: "" });
  }, [known, first, update]);
  const current = known ?? first;
  if (!current) return <Empty title="Não há disciplinas cadastradas." />;

  const draw2018 = () => {
    const hit = draw(current.themes2018);
    if (hit) update({ themeLabel: `Tema ${hit.index + 1} (2018)`, theme: hit.value });
  };
  const draw2026 = () => {
    const hit = draw(current.syllabus2026);
    if (hit) update({ themeLabel: `Tópico ${hit.index + 1} do programa 2026`, theme: hit.value });
  };
  const noTheme2018 = current.themes2018.length === 0;

  return (
    <>
      <SelectField
        label="Disciplina"
        value={current.name}
        onChange={(event) => update({ subject: event.target.value, themeLabel: "" })}
      >
        {list.map((item) => (
          <option key={item.name} value={item.name}>
            {item.name}
          </option>
        ))}
      </SelectField>
      <div className="flex flex-wrap gap-2.5">
        <Button variant="primary" onClick={draw2018} disabled={noTheme2018}>
          Sortear tema de 2018
        </Button>
        <Button onClick={draw2026} disabled={current.syllabus2026.length === 0}>
          Sortear tópico do programa 2026
        </Button>
      </div>
      {noTheme2018 && (
        <p className="text-[0.86rem] text-muted">
          Em 2018 não houve AEE. Sorteie um tópico do programa de 2026.
        </p>
      )}
      {state.themeLabel && <p className="text-[0.9rem] text-muted">Sorteado: {state.themeLabel}</p>}
      <TextAreaField
        label="Tema sorteado"
        rows={2}
        hint="Pode digitar outro tema, se quiser."
        value={state.theme}
        onChange={(event) => update({ theme: event.target.value, themeLabel: "" })}
      />
      <TextField
        label="Seu recorte"
        hint="Qual parte do tema cabe em 20 minutos. Ex.: “Só a 1ª lei de Mendel, com cruzamento de ervilhas”."
        value={state.cut}
        onChange={(event) => update({ cut: event.target.value })}
      />
    </>
  );
}

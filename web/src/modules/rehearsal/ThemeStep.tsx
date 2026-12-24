import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchSubjects, subjectsKey } from "../../api/catalog";
import type { Subject } from "../../api/models";
import { Empty, Loading, QueryView } from "../../components/States";
import { Button, SelectField, TextAreaField, TextField } from "../../components/ui";
import { draw } from "./draw";
import { RESULT_RESET } from "../../lib/store";
import type { RehearsalSession } from "./useRehearsalSession";
import { StepFrame } from "./StepFrame";

/** Step 1: the subject, the draw of a theme (2018 or 2026), the theme text and the candidate's cut. */
export function ThemeStep({ session, isNext }: { session: RehearsalSession; isNext: boolean }) {
  const subjects = useQuery({ queryKey: subjectsKey, queryFn: fetchSubjects });
  return (
    <StepFrame number={1} title="Sorteio do tema">
      <QueryView query={subjects} loading={<Loading text="Carregando disciplinas…" />}>
        {(list) => <ThemeFields list={list} session={session} isNext={isNext} />}
      </QueryView>
    </StepFrame>
  );
}

function ThemeFields({
  list,
  session,
  isNext,
}: {
  list: Subject[];
  session: RehearsalSession;
  isNext: boolean;
}) {
  const { state, update } = session;
  const known = list.find((item) => item.name === state.subject);
  // A subject saved in an older copy, or removed from the catalogue: the first one of the list takes its place.
  const first = list[0];
  useEffect(() => {
    if (!known && first) update({ subject: first.name, themeLabel: "" });
  }, [known, first, update]);
  const current = known ?? first;
  if (!current) return <Empty title="Não há disciplinas cadastradas." />;

  // A new theme starts its own result: the evaluation, the questions and the transcript of the old one go.
  const draw2018 = () => {
    const hit = draw(current.themes2018);
    if (hit) update({ themeLabel: `Tema ${hit.index + 1} (2018)`, theme: hit.value, ...RESULT_RESET });
  };
  const draw2026 = () => {
    const hit = draw(current.syllabus2026);
    if (hit)
      update({ themeLabel: `Tópico ${hit.index + 1} do programa 2026`, theme: hit.value, ...RESULT_RESET });
  };
  const noTheme2018 = current.themes2018.length === 0;

  return (
    <>
      <SelectField
        label="Disciplina"
        value={current.name}
        onChange={(event) =>
          update({ subject: event.target.value, themeLabel: "", theme: "", ...RESULT_RESET })
        }
      >
        {list.map((item) => (
          <option key={item.name} value={item.name}>
            {item.name}
          </option>
        ))}
      </SelectField>
      <div className="flex flex-wrap gap-2.5">
        <Button variant={isNext ? "primary" : "outline"} onClick={draw2018} disabled={noTheme2018}>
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
        // Typing over a drawn theme is a switch of theme: its result goes. Editing a typed one keeps it.
        onChange={(event) =>
          update((prev) => ({
            theme: event.target.value,
            themeLabel: "",
            ...(prev.themeLabel ? RESULT_RESET : {}),
          }))
        }
      />
      <TextField
        label="Seu recorte"
        hint="Qual parte do tema cabe em 20 minutos. Ex.: “Só um conceito do tema, explicado com um exemplo do dia a dia”."
        value={state.cut}
        onChange={(event) => update({ cut: event.target.value })}
      />
    </>
  );
}

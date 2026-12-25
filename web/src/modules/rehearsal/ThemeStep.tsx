import { SelectField, TextAreaField, TextField } from "../../components/ui";
import type { Subject } from "../../api/models";
import { RESULT_RESET } from "../../lib/store";
import type { RehearsalSession } from "./useRehearsalSession";

/** The theme step's fields: the subject, the theme text (drawn or typed) and the candidate's cut. */
export function ThemeFields({
  subjects,
  current,
  session,
}: {
  subjects: Subject[];
  current: Subject;
  session: RehearsalSession;
}) {
  const { state, update } = session;
  return (
    <div className="step-stack">
      <SelectField
        label="Disciplina"
        value={current.name}
        onChange={(event) =>
          update({ subject: event.target.value, themeLabel: "", theme: "", ...RESULT_RESET })
        }
      >
        {subjects.map((item) => (
          <option key={item.name} value={item.name}>
            {item.name}
          </option>
        ))}
      </SelectField>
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
    </div>
  );
}

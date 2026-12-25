import { Sheet } from "../../components/board";
import { TextAreaField } from "../../components/ui";
import { EMPTY_PLAN, type PlanFields } from "../../lib/store";
import { PLAN_FIELDS } from "./planFields";
import type { RehearsalSession } from "./useRehearsalSession";

/** The five free-text fields of the plan, on the sheet "Plano de aula": the document handed to the panel. */
export function PlanFieldsSheet({ session }: { session: RehearsalSession }) {
  const { state, update } = session;
  const setField = (key: keyof PlanFields, value: string) =>
    update((prev) => ({ plan: { ...prev.plan, [key]: value } }));
  return (
    <Sheet title="Plano de aula" titleId="plan-sheet-title" magnet="blue">
      {PLAN_FIELDS.map((field) => (
        <TextAreaField
          key={field.key}
          label={field.label}
          hint={field.hint}
          rows={field.rows}
          value={state.plan[field.key] ?? EMPTY_PLAN[field.key]}
          onChange={(event) => setField(field.key, event.target.value)}
        />
      ))}
    </Sheet>
  );
}

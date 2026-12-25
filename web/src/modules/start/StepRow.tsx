import { Link } from "@tanstack/react-router";
import { MarkerStroke } from "../../components/motion";
import type { StartingStepId } from "../../lib/store";
import type { StartingStep } from "./steps";

/** One step as a row of the checklist: the native checkbox, the title, a marker tick when done, its facts and its link. */
export function StepRow({
  step,
  index,
  checked,
  onChange,
}: {
  step: StartingStep;
  index: number;
  checked: boolean;
  onChange: (id: StartingStepId, checked: boolean) => void;
}) {
  return (
    <li className="start-row" data-done={checked ? "" : undefined}>
      <label className="start-check">
        <input
          type="checkbox"
          checked={checked}
          onChange={(event) => onChange(step.id, event.target.checked)}
          className="start-box"
        />
        <span className="start-title">
          {index + 1}. {step.title}
        </span>
        {/* Mounted only when done: the marker draws the tick each time the step is checked. */}
        {checked && <MarkerStroke shape="tick" className="start-tick" />}
      </label>
      <p className="start-facts">{step.text}</p>
      <Link to={step.to} className="start-link">
        {step.linkLabel}
      </Link>
    </li>
  );
}

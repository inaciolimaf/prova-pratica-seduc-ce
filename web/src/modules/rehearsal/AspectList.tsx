import type { AspectGrade } from "../../api/models";
import { formatNumber } from "../../lib/formatting";
import { AlertIcon } from "../../components/icons";
import { clampGrade } from "./evaluation";

/**
 * One panel's five aspects, as the rows of its barema: the aspect, the grade out of its maximum and the examiner's
 * comment. A zero is a failed criterion: it is red, with its word beside the figure.
 */
export function AspectList({ title, grades, max }: { title: string; grades: AspectGrade[]; max: number }) {
  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-heading font-bold">{title}</h3>
      <ul className="flex flex-col">
        {grades.slice(0, 5).map((item, index) => {
          const grade = clampGrade(item.grade, max);
          const failed = grade === 0;
          return (
            <li key={`${index}-${item.aspect}`} className="barema-row" data-failed={failed ? "" : undefined}>
              <span className="barema-aspect">{item.aspect}</span>
              <span className="barema-points">
                {failed && <AlertIcon className="size-4" />}
                {`${formatNumber(grade, 2)} / ${formatNumber(max, 1)}`}
                {failed && <span> zerado</span>}
              </span>
              <span className="barema-comment">{item.comment}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

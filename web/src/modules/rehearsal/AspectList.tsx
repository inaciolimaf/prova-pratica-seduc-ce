import type { AspectGrade } from "../../api/models";
import { formatNumber } from "../../lib/formatting";
import { clampGrade } from "./evaluation";

/** One panel's five aspects: the grade out of its maximum and the examiner's comment (legacy "asp" rows). */
export function AspectList({ title, grades, max }: { title: string; grades: AspectGrade[]; max: number }) {
  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-[1.05rem] font-semibold">{title}</h3>
      <ul className="flex flex-col">
        {grades.slice(0, 5).map((item, index) => (
          <li
            key={`${index}-${item.aspect}`}
            className="grid grid-cols-[auto_1fr_auto] items-baseline gap-x-3 gap-y-1 border-b border-line py-2 last:border-b-0"
          >
            <span className="font-mono font-bold text-marker">{item.aspect}</span>
            <span className="text-right font-mono tabular-nums whitespace-nowrap">
              {`${formatNumber(clampGrade(item.grade, max), 2)} / ${formatNumber(max, 1)}`}
            </span>
            <span className="col-span-3 text-[0.92rem] break-words text-muted sm:col-span-2 sm:col-start-2">
              {item.comment}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

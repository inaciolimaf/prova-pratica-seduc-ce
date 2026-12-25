import type { ReactNode } from "react";
import { MarkerStroke } from "../../components/motion";
import { Button } from "../../components/ui";
import { Handwritten } from "../../components/board";

/**
 * One step of the Simulado. Closed, it is a row: the number (a marker tick once it is done), the title, what the
 * candidate has so far in marker, and a quiet "Abrir" or "Ver". Open, its content follows the row.
 */
export function StepRow({
  id,
  number,
  title,
  done,
  summary,
  open,
  onToggle,
  onFocusWithin,
  children,
}: {
  id: string;
  number: number;
  title: string;
  done: boolean;
  summary: string;
  open: boolean;
  onToggle: () => void;
  onFocusWithin: () => void;
  children: ReactNode;
}) {
  const contentId = `step-${id}`;
  const verb = open ? "Fechar" : done ? "Ver" : "Abrir";
  return (
    <li className="step" data-open={open ? "" : undefined}>
      <div className="step-row">
        <span className="step-mark">
          {done ? (
            <>
              <MarkerStroke shape="tick" className="step-tick" />
              <span className="sr-only">{number}</span>
            </>
          ) : (
            number
          )}
        </span>
        <span className="step-text">
          <h2 className="step-title">{title}</h2>
          <Handwritten as="span" className="step-summary">
            {summary}
          </Handwritten>
        </span>
        <Button
          variant="quiet"
          aria-expanded={open}
          aria-controls={open ? contentId : undefined}
          aria-label={`${verb}: ${title}`}
          onClick={onToggle}
        >
          {verb}
        </Button>
      </div>
      {open && (
        <div id={contentId} className="step-body" onFocus={onFocusWithin}>
          {children}
        </div>
      )}
    </li>
  );
}

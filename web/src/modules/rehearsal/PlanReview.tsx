import { Sheet } from "../../components/board";
import { Button } from "../../components/ui";
import { AlertIcon } from "../../components/icons";
import type { PlanPanel } from "./usePlanPanel";

/** The panel's review of the plan: the status line, the error with its retry, and the text on a sheet that snaps on. */
export function PlanReview({ review }: { review: PlanPanel["review"] }) {
  // The status line is in the page before the text arrives: a change in it is what the screen reader announces.
  const done = !review.loading && !review.error && review.text !== "";
  return (
    <>
      <p role="status" className="text-small text-muted">
        {done ? "A banca terminou o parecer." : ""}
      </p>
      {review.error ? (
        <div role="alert" className="error-block">
          <p className="error-line">
            <AlertIcon className="size-5 shrink-0" />
            {review.error}
          </p>
          <Button onClick={review.review}>Tentar de novo</Button>
        </div>
      ) : (
        review.text !== "" && (
          <Sheet snap title="Parecer da banca" titleId="plan-review-title" magnet="red">
            <div aria-busy={review.loading} className="review-text">
              {review.text}
            </div>
          </Sheet>
        )
      )}
    </>
  );
}

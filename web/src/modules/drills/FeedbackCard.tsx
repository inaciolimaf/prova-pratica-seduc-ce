import type { DrillFeedback } from "../../api/models";
import { Handwritten, Sheet } from "../../components/board";
import { Button } from "../../components/ui";
import { VERDICT_LABEL } from "./drills";

/** The panel's feedback on one drill, on a magnet sheet: the verdict in the panel's red marker, the rest in print. */
export function FeedbackCard({ feedback, onAgain }: { feedback: DrillFeedback; onAgain: () => void }) {
  return (
    <Sheet
      snap
      titleId="retorno-titulo"
      title={
        <>
          Retorno da banca IA:{" "}
          <Handwritten as="span" ink="panel">
            {VERDICT_LABEL[feedback.verdict]}
          </Handwritten>
        </>
      }
      foot={<Button onClick={onAgain}>Tentar de novo</Button>}
      className="flex flex-col gap-3.5"
    >
      <div>
        <p className="font-bold">O que foi bem</p>
        <ul className="list-disc pl-6">
          {feedback.strengths.map((item, index) => (
            <li key={index}>{item}</li>
          ))}
        </ul>
      </div>
      <div>
        <p className="font-bold">O que ajustar</p>
        <ol className="flex flex-col gap-2.5 pl-6">
          {feedback.fixes.map((fix, index) => (
            <li key={index}>
              <p>{fix.problem}</p>
              <p className="text-muted">
                <span className="font-bold text-ink">Diga assim: </span>“{fix.how}”
              </p>
            </li>
          ))}
        </ol>
      </div>
      <p>
        <span className="font-bold">Na próxima tentativa: </span>
        {feedback.nextTry}
      </p>
    </Sheet>
  );
}

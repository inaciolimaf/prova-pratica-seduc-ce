import type { DrillFeedback } from "../../api/models";
import { Button, CARD_CLASS } from "../../components/ui";
import { VERDICT_LABEL } from "./drills";

/** The panel's feedback on one drill: the verdict, what went well, the fixes with a ready sentence, the next try. */
export function FeedbackCard({ feedback, onAgain }: { feedback: DrillFeedback; onAgain: () => void }) {
  return (
    <section className={`${CARD_CLASS} flex flex-col gap-3.5`} aria-labelledby="retorno-titulo">
      <h3 id="retorno-titulo" className="text-[1.1rem] font-extrabold">
        Retorno da banca IA: <span className="text-marker">{VERDICT_LABEL[feedback.verdict]}</span>
      </h3>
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
      <div>
        <Button variant="primary" onClick={onAgain}>
          Tentar de novo
        </Button>
      </div>
    </section>
  );
}

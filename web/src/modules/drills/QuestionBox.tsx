import { Handwritten } from "../../components/board";
import { ErrorView } from "../../components/States";
import { Button } from "../../components/ui";
import type { useDrillSession } from "./useDrillSession";

type Session = ReturnType<typeof useDrillSession>;

/** The question of the "answer" drill: the panel asks it once, then the candidate answers within the two minutes. */
export function QuestionBox({ session }: { session: Session }) {
  const { question } = session;
  return (
    <div className="drill-question">
      <p className="font-bold">Pergunta da banca</p>
      {question.data ? (
        <Handwritten ink="panel" as="p">
          {question.data.question}
        </Handwritten>
      ) : (
        <p className="text-muted">Ainda não há pergunta.</p>
      )}
      {question.isError && <ErrorView error={question.error} onRetry={() => question.mutate()} />}
      <div>
        <Button loading={question.isPending} onClick={() => question.mutate()}>
          {question.isPending
            ? "Pedindo a pergunta…"
            : question.data
              ? "Outra pergunta"
              : "Receber uma pergunta da banca"}
        </Button>
      </div>
    </div>
  );
}

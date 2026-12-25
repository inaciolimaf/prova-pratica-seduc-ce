import { useQuery } from "@tanstack/react-query";
import { fetchSubjects, subjectsKey } from "../../api/catalog";
import { Board, BoardBody, BoardHeader, Ledge } from "../../components/board";
import { Loading, QueryView } from "../../components/States";
import { RehearsalBoard } from "./RehearsalBoard";
import { RehearsalFacts } from "./RehearsalFacts";
import { useRehearsalSession } from "./useRehearsalSession";

export { nextStep, type RehearsalStepId } from "./steps";

/** "Simulado": the lesson in five steps, from the draw of the theme to the evaluation, written on one board. */
export function RehearsalScreen() {
  const session = useRehearsalSession();
  const subjects = useQuery({ queryKey: subjectsKey, queryFn: fetchSubjects });
  return (
    <Board>
      <BoardHeader
        dateline="Prova prática SEDUC-CE 2026, simulado"
        title="Dê a aula. A banca IA avalia."
        facts={<RehearsalFacts state={session.state} />}
      />
      <BoardBody>
        <QueryView query={subjects} loading={<Loading text="Carregando disciplinas…" />}>
          {(list) => <RehearsalBoard list={list} session={session} />}
        </QueryView>
      </BoardBody>
      <Ledge>
        Fale como se estivesse na sala. A página transcreve sua fala, controla os 20 minutos, faz a arguição
        (as perguntas que a banca faz depois da aula) e dá a nota no barema (a tabela de critérios da
        CEV/UECE, em que cada critério vale pontos).
      </Ledge>
    </Board>
  );
}

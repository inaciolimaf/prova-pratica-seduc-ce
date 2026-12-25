import { useQuery } from "@tanstack/react-query";
import { getRouteApi, Link } from "@tanstack/react-router";
import { fetchSubjects, subjectsKey } from "../../api/catalog";
import type { Subject } from "../../api/models";
import type { TopicKey } from "../../api/training";
import { Board, BoardBody, BoardHeader, Ledge } from "../../components/board";
import { BackIcon } from "../../components/icons";
import { ErrorView, Loading } from "../../components/States";
import { TopicBody } from "./TopicBody";
import { parseTopicKey, topicTextOf } from "./topic";

const route = getRouteApi("/temas/$subject/$kind/$index");

/** "Estudo" and "Aula modelo" of one topic: the URL names the topic, `?view=` names the view. One board. */
export function TopicScreen() {
  const params = route.useParams();
  const { view } = route.useSearch();
  const topic = parseTopicKey(params.subject, params.kind, params.index);
  const subjects = useQuery({ queryKey: subjectsKey, queryFn: fetchSubjects });
  return (
    <Board>
      <Link to="/temas" className="topic-back">
        <BackIcon className="size-5" />
        Voltar aos temas
      </Link>
      {subjects.isPending && (
        <BoardBody>
          <Loading text="Carregando o tema…" />
        </BoardBody>
      )}
      {subjects.isError && (
        <BoardBody>
          <ErrorView error={subjects.error} onRetry={() => void subjects.refetch()} />
        </BoardBody>
      )}
      {subjects.data && <TopicContent list={subjects.data} topic={topic} view={view} />}
    </Board>
  );
}

function TopicContent({
  list,
  topic,
  view,
}: {
  list: Subject[];
  topic: TopicKey | null;
  view: "estudo" | "aula";
}) {
  const text = topic ? topicTextOf(list, topic) : null;
  if (!topic || text === null) {
    return (
      <>
        <BoardHeader dateline="Prova prática SEDUC-CE 2026, estudo do tema" title="Tema não encontrado" />
        <BoardBody>
          <p className="text-muted">Este tema não existe no banco de temas.</p>
        </BoardBody>
        <Ledge />
      </>
    );
  }
  return <TopicBody topic={topic} text={text} view={view} />;
}

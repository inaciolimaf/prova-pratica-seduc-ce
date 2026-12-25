import { Link } from "@tanstack/react-router";
import type { TopicKey } from "../../api/training";

/** "Estudo" and "Aula modelo": links that set `?view=`; the current one is marked in marker blue with `aria-current`. */
export function TopicViews({ topic, view }: { topic: TopicKey; view: "estudo" | "aula" }) {
  const params = { subject: topic.subject, kind: topic.kind, index: String(topic.index) };
  return (
    <nav aria-label="Estudo do tema" className="topic-views">
      {(["estudo", "aula"] as const).map((option) => (
        <Link
          key={option}
          to="/temas/$subject/$kind/$index"
          params={params}
          search={{ view: option }}
          aria-current={view === option ? "page" : undefined}
          className="topic-view"
        >
          {option === "estudo" ? "Estudo" : "Aula modelo"}
        </Link>
      ))}
    </nav>
  );
}

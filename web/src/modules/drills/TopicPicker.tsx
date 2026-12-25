import { useQuery } from "@tanstack/react-query";
import { fetchSubjects, subjectsKey } from "../../api/catalog";
import type { Subject } from "../../api/models";
import { BoardSection } from "../../components/board";
import { Loading, QueryView } from "../../components/States";
import { Button } from "../../components/ui";
import { draw } from "../rehearsal";
import { drawableTopics, type DrillTopic } from "./drills";

/** The topic the drills are about: what is in use is written in the header; here it is drawn again. */
export function TopicPicker({
  topic,
  onChange,
}: {
  topic: DrillTopic;
  onChange: (topic: DrillTopic) => void;
}) {
  const subjects = useQuery({ queryKey: subjectsKey, queryFn: fetchSubjects });
  return (
    <BoardSection title="Tema" titleId="tema-titulo" className="flex flex-col gap-3">
      {topic.text === "" && (
        <p>Nenhum tema escolhido ainda. Sorteie um, ou escolha um tema na página Temas.</p>
      )}
      <QueryView query={subjects} loading={<Loading text="Carregando temas…" />}>
        {(list) => <DrawButton subjects={list} subject={topic.subject} onDraw={onChange} />}
      </QueryView>
    </BoardSection>
  );
}

function DrawButton({
  subjects,
  subject,
  onDraw,
}: {
  subjects: Subject[];
  subject: string;
  onDraw: (topic: DrillTopic) => void;
}) {
  const current = subjects.find((item) => item.name === subject) ?? subjects[0];
  const pool = current ? drawableTopics(current) : [];
  const sortear = () => {
    const hit = draw(pool);
    if (!current || !hit) return;
    // The drill keeps its own topic: the rehearsal's theme, plan and result stay as they are.
    onDraw({ subject: current.name, label: hit.value.label, text: hit.value.text });
  };
  return (
    <div>
      <Button onClick={sortear} disabled={pool.length === 0}>
        Sortear um tema
      </Button>
    </div>
  );
}

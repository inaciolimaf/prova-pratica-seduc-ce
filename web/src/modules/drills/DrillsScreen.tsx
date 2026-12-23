import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { DrillId } from "../../api/models";
import { fetchSubjects, subjectsKey } from "../../api/catalog";
import type { Subject } from "../../api/models";
import { Empty, Loading, QueryView } from "../../components/States";
import { Button, Card } from "../../components/ui";
import { loadState, saveState, type DrillRecord } from "../../lib/store";
import { draw } from "../rehearsal";
import { DRILLS, drawableTopics, lastResultText, type DrillTopic } from "./drills";
import { DrillWorkspace } from "./DrillWorkspace";

const topicFromStore = (): DrillTopic => {
  const saved = loadState();
  return { subject: saved.subject, label: saved.themeLabel, text: saved.theme };
};

/** "Treinos": one part of the lesson at a time (intro, a concept, the closing, an answer), with the panel's feedback. */
export function DrillsScreen() {
  const [drill, setDrill] = useState<DrillId>("intro");
  const [topic, setTopic] = useState<DrillTopic>(topicFromStore);
  const [results, setResults] = useState<Partial<Record<DrillId, DrillRecord>>>(
    () => loadState().drillResults,
  );

  return (
    <div className="flex flex-col gap-5">
      <span className="text-[0.74rem] font-bold tracking-[0.09em] text-muted uppercase">Treinos</span>
      <h1 className="text-[clamp(1.7rem,4.5vw,2.4rem)] font-extrabold tracking-tight">Treine em pedaços</h1>
      <p className="max-w-[65ch] text-[1.08rem] text-muted">
        Não precisa dar a aula inteira para melhorar. Treine uma parte, ouça o retorno da banca IA e tente de
        novo.
      </p>

      <section aria-labelledby="escolha-titulo" className="flex flex-col gap-3">
        <h2 id="escolha-titulo" className="text-[1.2rem] font-extrabold">
          1. Escolha o treino
        </h2>
        <div role="group" aria-label="Treinos">
          <ul className="grid gap-3 sm:grid-cols-2">
            {DRILLS.map((item) => (
              <li key={item.id} className="flex flex-col items-start gap-1.5">
                <Button
                  variant={drill === item.id ? "primary" : "outline"}
                  aria-pressed={drill === item.id}
                  onClick={() => setDrill(item.id)}
                >
                  {item.label} · {item.minutes} min
                </Button>
                <p className="text-[0.86rem] text-muted">{lastResultText(results[item.id])}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <TopicPicker topic={topic} onChange={setTopic} />

      {topic.text === "" ? (
        <Empty title="Escolha um tema para treinar." />
      ) : (
        <Card>
          <DrillWorkspace
            key={`${drill}-${topic.subject}-${topic.text}`}
            drill={drill}
            topic={topic}
            onSaved={(record) => setResults((prev) => ({ ...prev, [drill]: record }))}
          />
        </Card>
      )}
    </div>
  );
}

function TopicPicker({ topic, onChange }: { topic: DrillTopic; onChange: (topic: DrillTopic) => void }) {
  const subjects = useQuery({ queryKey: subjectsKey, queryFn: fetchSubjects });
  return (
    <section aria-labelledby="tema-titulo" className="flex flex-col gap-3">
      <h2 id="tema-titulo" className="text-[1.2rem] font-extrabold">
        2. Tema
      </h2>
      <p>
        {topic.text === "" ? (
          "Nenhum tema escolhido ainda. Sorteie um, ou escolha um tema na página Temas."
        ) : (
          <>
            <span className="text-muted">{topic.label}: </span>
            {topic.text}
          </>
        )}
      </p>
      <QueryView query={subjects} loading={<Loading text="Carregando temas…" />}>
        {(list) => <DrawButton subjects={list} subject={topic.subject} onDraw={onChange} />}
      </QueryView>
    </section>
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
    saveState({ ...loadState(), subject: current.name, themeLabel: hit.value.label, theme: hit.value.text });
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

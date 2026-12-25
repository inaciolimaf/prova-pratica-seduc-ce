import { useState } from "react";
import type { DrillId } from "../../api/models";
import { Board, BoardBody, BoardHeader, BoardSection, Ledge, Line, Written } from "../../components/board";
import { Empty } from "../../components/States";
import { loadState, type DrillRecord } from "../../lib/store";
import { DrillChoice } from "./DrillChoice";
import { DrillWorkspace } from "./DrillWorkspace";
import { TopicPicker } from "./TopicPicker";
import { type DrillTopic } from "./drills";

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
  const facts =
    topic.text === "" ? undefined : (
      <>
        <Written label="Disciplina">{topic.subject}</Written>
        <Written label={topic.label || "Tema"}>{topic.text}</Written>
      </>
    );

  return (
    <Board>
      <BoardHeader dateline="Prova prática SEDUC-CE 2026, treinos" title="Treine em pedaços" facts={facts} />
      <BoardBody>
        <BoardSection title="Escolha o treino" titleId="escolha-titulo">
          <DrillChoice drill={drill} results={results} onChange={setDrill} />
        </BoardSection>
        <Line />
        <TopicPicker topic={topic} onChange={setTopic} />
        <Line weight="strong" />
        {topic.text === "" ? (
          <Empty title="Escolha um tema para treinar.">
            <p>Para treinar, o tema define a banca e as perguntas. Sorteie um tema no passo 2.</p>
          </Empty>
        ) : (
          <DrillWorkspace
            key={`${drill}-${topic.subject}-${topic.text}`}
            drill={drill}
            topic={topic}
            onSaved={(record) => setResults((prev) => ({ ...prev, [drill]: record }))}
          />
        )}
      </BoardBody>
      <Ledge>
        Não precisa dar a aula inteira para melhorar. Treine uma parte, ouça o retorno da banca IA e tente de
        novo.
      </Ledge>
    </Board>
  );
}

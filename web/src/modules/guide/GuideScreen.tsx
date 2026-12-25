import { Board, BoardBody, BoardHeader, Ledge } from "../../components/board";
import { BaremaSection } from "./Barema";
import { ExamFacts, IntroSection } from "./Intro";
import { PlanSection, RoteiroSection, RulesSection, TipsSection } from "./Practice";
import { SourcesSection } from "./Sources";
import { StatsSection } from "./Stats";

/** "Como funciona": the exam explained on the board (spec 04 §7). Only the assembly lives here. */
export function GuideScreen() {
  return (
    <Board>
      <BoardHeader
        dateline="Prova prática SEDUC-CE 2026, como funciona"
        title="20 minutos de aula, um quadro branco e três examinadores"
        facts={<ExamFacts />}
      />
      <BoardBody>
        <IntroSection />
        <BaremaSection />
        <StatsSection />
        <RulesSection />
        <RoteiroSection />
        <TipsSection />
        <PlanSection />
        <SourcesSection />
      </BoardBody>
      <Ledge>
        Tudo aqui vem do edital, dos comunicados da CEV/UECE de 2018 e das estatísticas dessa banca. Para
        treinar com a mesma régua, use o Simulado.
      </Ledge>
    </Board>
  );
}

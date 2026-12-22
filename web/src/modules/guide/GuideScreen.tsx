import { IntroSection } from "./Intro";
import { BaremaSection } from "./Barema";
import { StatsSection } from "./Stats";
import { PlanSection, RoteiroSection, RulesSection, SourcesSection, TipsSection } from "./Practice";

/** "Como funciona": the explanatory page, the first tab. Only the assembly lives here. */
export function GuideScreen() {
  return (
    <div className="flex flex-col gap-4">
      <IntroSection />
      <BaremaSection />
      <StatsSection />
      <RulesSection />
      <RoteiroSection />
      <TipsSection />
      <PlanSection />
      <div className="mt-6">
        <SourcesSection />
      </div>
    </div>
  );
}

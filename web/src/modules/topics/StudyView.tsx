import type { StudyGuide } from "../../api/models";
import { Section } from "./Sections";

/** The study guide of a topic: the essentials, the words that matter, an example, the mistakes, the questions. */
export function StudyView({ guide }: { guide: StudyGuide }) {
  return (
    <div className="flex flex-col gap-4">
      <Section title="O essencial">
        {guide.essentials.map((paragraph, index) => (
          <p key={index} className="text-[1rem] leading-relaxed">
            {paragraph}
          </p>
        ))}
      </Section>
      <Section title="Conceitos-chave">
        <dl className="flex flex-col gap-3">
          {guide.keyConcepts.map((concept) => (
            <div key={concept.term}>
              <dt className="font-bold">{concept.term}</dt>
              <dd className="text-muted">{concept.meaning}</dd>
            </div>
          ))}
        </dl>
      </Section>
      <Section title="Exemplo do dia a dia">
        <p className="leading-relaxed">{guide.everydayExample}</p>
      </Section>
      <Section title="Erros comuns">
        <ul className="list-disc pl-6">
          {guide.commonMistakes.map((mistake, index) => (
            <li key={index}>{mistake}</li>
          ))}
        </ul>
      </Section>
      <Section title="Perguntas prováveis da banca">
        <p className="text-[0.9rem] text-muted">Pense na resposta antes e clique para conferir.</p>
        <div className="flex flex-col gap-2">
          {guide.likelyQuestions.map((item) => (
            <details key={item.question} className="rounded-lg border border-line p-3">
              <summary className="cursor-pointer font-bold">{item.question}</summary>
              <p className="mt-2 leading-relaxed">{item.answer}</p>
            </details>
          ))}
        </div>
      </Section>
      <Section title="Onde estudar">
        <ul className="list-disc pl-6">
          {guide.references.map((reference) => (
            <li key={reference.id}>{reference.citation}</li>
          ))}
        </ul>
      </Section>
    </div>
  );
}

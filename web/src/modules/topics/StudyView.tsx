import type { StudyGuide } from "../../api/models";
import { Section } from "./Sections";

/** The study guide of a topic: the essentials, the words that matter, an example, the mistakes, the questions. */
export function StudyView({ guide }: { guide: StudyGuide }) {
  // A reference with no citation would show as an empty bullet: only the ones with text are listed.
  const references = guide.references.filter((reference) => (reference.citation ?? "").trim() !== "");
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
            <details key={item.question} className="group rounded-lg border border-line p-3">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-2 font-bold [&::-webkit-details-marker]:hidden">
                {item.question}
                <Chevron />
              </summary>
              <p className="mt-2 leading-relaxed">{item.answer}</p>
            </details>
          ))}
        </div>
      </Section>
      <Section title="Onde estudar">
        {references.length > 0 ? (
          <ul className="list-disc pl-6">
            {references.map((reference) => (
              <li key={reference.id}>{reference.citation}</li>
            ))}
          </ul>
        ) : (
          <p className="text-muted">Nenhuma indicação de estudo para este tema ainda.</p>
        )}
      </Section>
    </div>
  );
}

/** The disclosure marker of a question: a chevron from the icon set, turned when the answer is open. */
function Chevron() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 16 16"
      className="size-4 shrink-0 transition-transform group-open:rotate-90 motion-reduce:transition-none"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <path d="M6 3.5 10.5 8 6 12.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

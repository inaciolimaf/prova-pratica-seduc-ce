import type { StudyGuide } from "../../api/models";
import { Line, Sheet } from "../../components/board";
import { ChevronIcon } from "../../components/icons";
import { Part } from "./Sections";

/**
 * The study guide of a topic, on a magnet sheet: the essentials, the words that matter, an example, the mistakes, the
 * questions (the answer behind each one) and where to study. The parts are separated by lines; the text is set in the
 * body face at about 70 characters a line, for reading.
 */
export function StudyView({ guide }: { guide: StudyGuide }) {
  // A reference with no citation would show as an empty bullet: only the ones with text are listed.
  const references = guide.references.filter((reference) => (reference.citation ?? "").trim() !== "");
  return (
    <Sheet snap aria-labelledby="study-title">
      <h2 id="study-title" tabIndex={-1} className="sheet-title">
        Explicação do tema
      </h2>
      <div className="topic-reading">
        <Part title="O essencial">
          {guide.essentials.map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
        </Part>
        <Line />
        <Part title="Conceitos-chave">
          <dl className="topic-terms">
            {guide.keyConcepts.map((concept) => (
              <div key={concept.term}>
                <dt className="font-bold">{concept.term}</dt>
                <dd>{concept.meaning}</dd>
              </div>
            ))}
          </dl>
        </Part>
        <Line />
        <Part title="Exemplo do dia a dia">
          <p>{guide.everydayExample}</p>
        </Part>
        <Line />
        <Part title="Erros comuns">
          <ul className="list-disc pl-6">
            {guide.commonMistakes.map((mistake, index) => (
              <li key={index}>{mistake}</li>
            ))}
          </ul>
        </Part>
        <Line />
        <Part title="Perguntas prováveis da banca">
          <p className="text-small text-muted">Pense na resposta antes e clique para conferir.</p>
          <div>
            {guide.likelyQuestions.map((item) => (
              <details key={item.question} className="topic-question">
                <summary>
                  {item.question}
                  <ChevronIcon className="topic-chevron size-4" />
                </summary>
                <p>{item.answer}</p>
              </details>
            ))}
          </div>
        </Part>
        <Line />
        <Part title="Onde estudar">
          {references.length > 0 ? (
            <ul className="list-disc pl-6">
              {references.map((reference) => (
                <li key={reference.id}>{reference.citation}</li>
              ))}
            </ul>
          ) : (
            <p className="text-muted">Nenhuma indicação de estudo para este tema ainda.</p>
          )}
        </Part>
      </div>
    </Sheet>
  );
}

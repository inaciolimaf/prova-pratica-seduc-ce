import { Button, TextAreaField } from "../../components/ui";
import { Handwritten } from "../../components/board";
import { isSpeechSynthesisSupported, speak } from "../../lib/voice";
import { languageFor } from "../../lib/speech";
import type { QuestionSlot } from "../../lib/store";
import type { RehearsalSession } from "./useRehearsalSession";

/** One of the panel's questions: the examiners' words in red marker, the candidate's answer as a field under it. */
export function QuestionCard({
  index,
  slot,
  session,
}: {
  index: number;
  slot: QuestionSlot;
  session: RehearsalSession;
}) {
  const { state, update, dictation, lesson, toggleAnswer, target } = session;
  const listening = dictation.listening && target === index;
  const setAnswer = (answer: string) =>
    update((prev) => ({
      questions: prev.questions.map((item, position) => (position === index ? { ...item, answer } : item)),
    }));

  return (
    <article className="question">
      <span className="question-who">{slot.who}</span>
      <Handwritten as="p" ink="panel">
        {slot.question}
      </Handwritten>
      <div className="step-actions">
        {isSpeechSynthesisSupported() && (
          <Button onClick={() => speak(`${slot.who}: ${slot.question}`, languageFor(state.subject))}>
            Ouvir pergunta
          </Button>
        )}
        {dictation.supported && (
          <Button onClick={() => toggleAnswer(index)} disabled={lesson.running}>
            {listening ? "Parar" : "Responder falando"}
          </Button>
        )}
      </div>
      <TextAreaField
        label={`Resposta à pergunta ${index + 1}`}
        rows={3}
        value={slot.answer}
        onChange={(event) => setAnswer(event.target.value)}
      />
    </article>
  );
}

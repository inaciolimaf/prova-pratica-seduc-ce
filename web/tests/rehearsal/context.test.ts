import { describe, expect, it } from "vitest";
import {
  EVALUATION_TRANSCRIPT_CHARS,
  evaluationRequest,
  lessonContext,
  questionsRequest,
  QUESTIONS_TRANSCRIPT_CHARS,
} from "../../src/modules/rehearsal/context";
import { freshState, type RehearsalState } from "../../src/lib/store";

const state: RehearsalState = {
  ...freshState(),
  subject: "Matemática",
  themeLabel: "Tema 2 (2018)",
  theme: "Equações",
  cut: "Só equações do 1º grau",
  plan: { objectives: "Resolver", content: "x", methodology: "m", assessment: "a", references: "r" },
  transcript: "[00:00] uma aula com equações",
  questions: [{ who: "Pedagogo", question: "Como avalia?", answer: "Com quiz" }],
  durationSec: 600,
};

describe("corpo dos pedidos ao painel", () => {
  it("o contexto da aula tem disciplina, tema, recorte e plano", () => {
    expect(lessonContext(state)).toEqual({
      subject: "Matemática",
      themeLabel: "Tema 2 (2018)",
      theme: "Equações",
      cut: "Só equações do 1º grau",
      plan: state.plan,
    });
  });

  it("as perguntas levam o fim da transcrição, limitado", () => {
    const long = { ...state, transcript: "a".repeat(QUESTIONS_TRANSCRIPT_CHARS + 10) };
    expect(questionsRequest(long).transcript).toHaveLength(QUESTIONS_TRANSCRIPT_CHARS);
  });

  it("a avaliação leva as métricas, a duração (inteira) e as respostas", () => {
    const request = evaluationRequest(state);
    expect(request.durationSec).toBe(600);
    expect(request.metrics).toEqual({ words: 4, wpm: 0, fillers: [] });
    expect(request.questions).toEqual([{ who: "Pedagogo", question: "Como avalia?", answer: "Com quiz" }]);
    expect(request.transcript).toBe("[00:00] uma aula com equações");
  });

  it("sem duração conhecida a avaliação manda zero", () => {
    expect(evaluationRequest({ ...state, durationSec: null }).durationSec).toBe(0);
  });

  it("a avaliação só olha a aula atual e limita o texto", () => {
    const long = {
      ...state,
      transcript: `velha\n\n--- novo ensaio ---\n${"b".repeat(EVALUATION_TRANSCRIPT_CHARS + 5)}`,
    };
    const request = evaluationRequest(long);
    expect(request.transcript).not.toContain("velha");
    expect(request.transcript).toHaveLength(EVALUATION_TRANSCRIPT_CHARS);
  });
});

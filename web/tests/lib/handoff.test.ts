import { beforeEach, describe, expect, it } from "vitest";
import { lessonReplacesWork, sendToRehearsal, themeReplacesWork } from "../../src/lib/handoff";
import { freshState, loadState, saveState, type RehearsalState } from "../../src/lib/store";

const PLAN = { objectives: "Objetivo", content: "", methodology: "", assessment: "", references: "" };

function saved(patch: Partial<RehearsalState>): RehearsalState {
  return { ...freshState(), themeLabel: "Tema 1 (2018)", theme: "Gêneros textuais", ...patch };
}

beforeEach(() => {
  window.localStorage.clear();
});

describe("sendToRehearsal: outro tema começa do zero", () => {
  it("outro tema zera recorte, plano, transcrição e resultado", () => {
    saveState(saved({ cut: "C", plan: PLAN, transcript: "fala", lastEvaluation: null, durationSec: 60 }));
    sendToRehearsal({ subject: "Biologia", themeLabel: "Tema 2 (2018)", theme: "Outro tema" });
    expect(loadState()).toMatchObject({
      subject: "Biologia",
      theme: "Outro tema",
      cut: "",
      transcript: "",
      durationSec: null,
      plan: freshState().plan,
    });
  });

  it("o mesmo tema mantém o recorte, o plano e o resultado", () => {
    saveState(saved({ cut: "C", plan: PLAN, transcript: "fala" }));
    sendToRehearsal({ subject: "Língua Portuguesa", themeLabel: "Tema 1 (2018)", theme: "Gêneros textuais" });
    expect(loadState()).toMatchObject({ cut: "C", plan: PLAN, transcript: "fala" });
  });

  it("a aula modelo traz o próprio recorte e plano, mesmo que o tema mude", () => {
    saveState(saved({ cut: "velho", plan: PLAN }));
    sendToRehearsal({ theme: "Outro", cut: "novo", plan: { ...PLAN, objectives: "Novo" } });
    expect(loadState()).toMatchObject({ theme: "Outro", cut: "novo", plan: { ...PLAN, objectives: "Novo" } });
  });
});

describe("quando pedir confirmação antes de trocar", () => {
  it("'Ensaiar' de outro tema pergunta se há plano ou recorte escritos", () => {
    expect(themeReplacesWork(saved({ plan: PLAN }), "Outro")).toBe(true);
    expect(themeReplacesWork(saved({ cut: "C" }), "Outro")).toBe(true);
    expect(themeReplacesWork(saved({ plan: PLAN }), "Gêneros textuais")).toBe(false);
    expect(themeReplacesWork(saved({}), "Outro")).toBe(false);
  });

  it("'Usar este plano' pergunta se há plano ou recorte escritos, em qualquer tema", () => {
    expect(lessonReplacesWork(saved({ plan: PLAN }))).toBe(true);
    expect(lessonReplacesWork(saved({ cut: "C" }))).toBe(true);
    expect(lessonReplacesWork(saved({}))).toBe(false);
  });
});

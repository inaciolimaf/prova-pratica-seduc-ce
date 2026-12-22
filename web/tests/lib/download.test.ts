import { afterEach, describe, expect, it, vi } from "vitest";
import { buildPlanHtml, downloadPlan } from "../../src/lib/download";

const DOC = {
  subject: "Língua Portuguesa",
  themeLabel: "Tema 1 (2018)",
  theme: "Gêneros & textos",
  plan: {
    objectives: "Identificar",
    content: "<conto>",
    methodology: "Leitura",
    assessment: "Quiz",
    references: "Autor, 2010",
  },
};

describe("plano em .doc", () => {
  it("segue o modelo: Verdana 9, as seções e a assinatura", () => {
    const html = buildPlanHtml(DOC);
    expect(html).toContain("Verdana");
    expect(html).toContain("PROVA PRÁTICA (AULA) – PLANO DE AULA");
    expect(html).toContain("1. Identificação");
    expect(html).toContain("4. Indicações Bibliográficas");
    expect(html).toContain("Assinatura do(a) candidato(a)");
  });

  it("não tem linha de série ou ano", () => {
    const html = buildPlanHtml(DOC).toLowerCase();
    expect(html).not.toContain("série");
    expect(html).not.toContain("serie");
    expect(html).not.toMatch(/\bano\b\s*(do|de|:)/);
  });

  it("escapa o texto do candidato", () => {
    const html = buildPlanHtml(DOC);
    expect(html).toContain("Gêneros &amp; textos");
    expect(html).toContain("&lt;conto&gt;");
    expect(html).not.toContain("<conto>");
  });

  it("quebras de linha viram <br>", () => {
    expect(buildPlanHtml({ ...DOC, plan: { ...DOC.plan, content: "a\nb" } })).toContain("a<br>b");
  });
});

describe("baixar o plano", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("dispara o download de plano-de-aula.doc e libera a URL", () => {
    const createObjectURL = vi.fn(() => "blob:plano");
    const revokeObjectURL = vi.fn();
    vi.stubGlobal("URL", Object.assign(URL, { createObjectURL, revokeObjectURL }));
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    downloadPlan(DOC);
    expect(createObjectURL).toHaveBeenCalledWith(expect.any(Blob));
    expect(click).toHaveBeenCalledTimes(1);
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:plano");
    click.mockRestore();
  });
});

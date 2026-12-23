import { describe, expect, it } from "vitest";
import { ApiError } from "../../src/api/client";
import { parseTopicKey, themeLabelFor, topicTextOf, isNotGenerated } from "../../src/modules/topics/topic";
import { SUBJECTS } from "../helpers/data";

describe("tema pela URL", () => {
  it("aceita um tipo conhecido e um índice inteiro", () => {
    expect(parseTopicKey("Língua Portuguesa", "t2018", "0")).toEqual({
      subject: "Língua Portuguesa",
      kind: "t2018",
      index: 0,
    });
    expect(parseTopicKey("Língua Portuguesa", "p2026", "12")?.index).toBe(12);
  });

  it("recusa outro tipo e índice que não é número inteiro", () => {
    expect(parseTopicKey("Língua Portuguesa", "t1999", "0")).toBeNull();
    expect(parseTopicKey("Língua Portuguesa", "t2018", "-1")).toBeNull();
    expect(parseTopicKey("Língua Portuguesa", "t2018", "1.5")).toBeNull();
  });

  it("o rótulo é o mesmo que o da lista de temas", () => {
    expect(themeLabelFor("t2018", 0)).toBe("Tema 1 (2018)");
    expect(themeLabelFor("p2026", 4)).toBe("Tópico 5 do programa 2026");
  });

  it("o texto do tema vem do catálogo; índice fora da lista não existe", () => {
    expect(topicTextOf(SUBJECTS, { subject: "Língua Portuguesa", kind: "t2018", index: 1 })).toBe(
      "Coesão e coerência",
    );
    expect(topicTextOf(SUBJECTS, { subject: "Língua Portuguesa", kind: "t2018", index: 9 })).toBeNull();
    expect(topicTextOf(SUBJECTS, { subject: "Biologia", kind: "p2026", index: 0 })).toBeNull();
  });

  it("só o 404 com o tipo not-generated quer dizer 'ainda não gerado'", () => {
    expect(isNotGenerated(new ApiError(404, "x", "not-generated"))).toBe(true);
    expect(isNotGenerated(new ApiError(404, "Tema não existe.", undefined))).toBe(false);
    expect(isNotGenerated(new ApiError(500, "x", "not-generated"))).toBe(false);
  });
});

describe("índice da URL: um tema, uma URL", () => {
  it("'007', '0 ' e '+1' não são índices: a aula tem uma única URL", () => {
    expect(parseTopicKey("Língua Portuguesa", "t2018", "007")).toBeNull();
    expect(parseTopicKey("Língua Portuguesa", "t2018", "01")).toBeNull();
    expect(parseTopicKey("Língua Portuguesa", "p2026", "+1")).toBeNull();
    expect(parseTopicKey("Língua Portuguesa", "p2026", "10")?.index).toBe(10);
  });
});

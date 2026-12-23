import { describe, expect, it } from "vitest";
import { loginUrl, safeReturnPath, sendsToLogin, waitText } from "../../src/lib/session";

describe("voltar: só caminhos deste app", () => {
  it("aceita um caminho relativo, com a busca", () => {
    expect(safeReturnPath("/temas")).toBe("/temas");
    // The URL parser writes the accent as its escape: the same path, in the form the browser uses.
    expect(safeReturnPath("/temas/Língua%20Portuguesa/t2018/0?view=aula")).toBe(
      "/temas/L%C3%ADngua%20Portuguesa/t2018/0?view=aula",
    );
  });

  it("recusa outro site, com ou sem protocolo (open redirect)", () => {
    expect(safeReturnPath("https://evil.example/x")).toBeNull();
    expect(safeReturnPath("//evil.example")).toBeNull();
    expect(safeReturnPath("/\\evil.example")).toBeNull();
    expect(safeReturnPath("javascript:alert(1)")).toBeNull();
    expect(safeReturnPath("temas")).toBeNull();
    expect(safeReturnPath("/temas\n//evil.example")).toBeNull();
  });

  it("recusa a própria tela de entrar e um valor vazio", () => {
    expect(safeReturnPath("/entrar?voltar=/temas")).toBeNull();
    expect(safeReturnPath("")).toBeNull();
    expect(safeReturnPath(undefined)).toBeNull();
  });

  it("a ida para entrar leva o caminho de volta codificado", () => {
    expect(loginUrl("/temas?view=aula")).toBe("/entrar?voltar=%2Ftemas%3Fview%3Daula");
  });
});

describe("espera do limite de tentativas", () => {
  it("em segundos, até um minuto", () => {
    expect(waitText(1)).toBe("1 segundo");
    expect(waitText(30)).toBe("30 segundos");
  });

  it("em minutos, arredondados para cima", () => {
    expect(waitText(60)).toBe("1 minuto");
    expect(waitText(61)).toBe("2 minutos");
    expect(waitText(600)).toBe("10 minutos");
  });
});

describe("401 manda para entrar", () => {
  it("a verificação de sessão e o próprio entrar não redirecionam (são parte do fluxo)", () => {
    expect(sendsToLogin("/api/auth/me", "/temas")).toBe(false);
    expect(sendsToLogin("/api/auth/login", "/entrar")).toBe(false);
    expect(sendsToLogin("/api/auth/password", "/conta")).toBe(false);
  });

  it("qualquer outra chamada redireciona, mas não na tela de entrar", () => {
    expect(sendsToLogin("/api/panel/questions", "/simulado")).toBe(true);
    expect(sendsToLogin("/api/admin/users", "/admin/usuarios")).toBe(true);
    expect(sendsToLogin("/api/panel/questions", "/entrar")).toBe(false);
  });
});

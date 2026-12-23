import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { renderScreen } from "../helpers/screen";

describe("cabeçalho e abas", () => {
  it("mostra as quatro abas e marca a atual", async () => {
    await renderScreen("/temas");
    const nav = screen.getByRole("navigation", { name: "Seções" });
    expect(nav).toHaveTextContent("Como funciona");
    expect(screen.getByRole("link", { name: "Temas" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Histórico" })).not.toHaveAttribute("aria-current");
  });

  it("trocar de aba muda o título do documento e leva o foco ao título da tela", async () => {
    const { user } = await renderScreen("/");
    await waitFor(() => expect(document.title).toBe("Como funciona · Ensaio da Prova Prática SEDUC-CE"));
    await user.click(screen.getByRole("link", { name: "Simulado" }));
    const title = await screen.findByRole("heading", { name: "Dê a aula. A banca IA avalia." });
    await waitFor(() => expect(document.title).toBe("Simulado · Ensaio da Prova Prática SEDUC-CE"));
    await waitFor(() => expect(title).toHaveFocus());
  });

  it("uma aula do tema tem o tema no título do documento", async () => {
    await renderScreen("/temas/Biologia/p2026/0");
    await waitFor(() =>
      expect(document.title).toBe("Biologia · Tópico 1 do programa 2026 · Ensaio da Prova Prática SEDUC-CE"),
    );
  });

  it("link de pular para o conteúdo existe", async () => {
    await renderScreen("/");
    expect(screen.getByRole("link", { name: "Pular para o conteúdo" })).toHaveAttribute("href", "#conteudo");
  });

  it("endereço que não existe mostra a página de não encontrada", async () => {
    await renderScreen("/nao-existe");
    expect(await screen.findByRole("heading", { name: "Página não encontrada" })).toBeInTheDocument();
    await userEvent.setup().click(screen.getByRole("link", { name: "Ir para Como funciona" }));
  });
});

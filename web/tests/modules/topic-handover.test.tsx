import { act, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { fakeApi, notGenerated } from "../helpers/api";
import { LESSON, STUDY } from "../helpers/data";
import { renderScreen } from "../helpers/screen";
import { freshState, loadState, saveState } from "../../src/lib/store";

const TOPIC = "/temas/L%C3%ADngua%20Portuguesa/t2018/0";
const STUDY_GET = "GET /api/topics/*/*/*/study";
const STUDY_POST = "POST /api/topics/*/*/*/study";
const LESSON_GET = "GET /api/topics/*/*/*/model-lesson";
const SIMULADO = "Dê a aula. A banca IA avalia.";
const SAVED_PLAN = {
  objectives: "Meu objetivo",
  content: "",
  methodology: "",
  assessment: "",
  references: "",
};

function deferred<T>() {
  let resolve: (value: T) => void = () => {};
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

describe("gerar sem perder a geração ao trocar de aba", () => {
  it("voltar à aba com a geração em curso mostra 'Gerando…' e não gera de novo", async () => {
    const held = deferred<typeof STUDY>();
    const api = fakeApi({
      [STUDY_GET]: notGenerated(),
      [LESSON_GET]: notGenerated(),
      [STUDY_POST]: () => held.promise,
    });
    const { user } = await renderScreen(TOPIC, { api });
    await user.click(await screen.findByRole("button", { name: "Gerar explicação" }));
    expect(await screen.findByText(/A IA está preparando… leva até 1 minuto/)).toBeInTheDocument();

    await user.click(screen.getByRole("link", { name: "Aula modelo" }));
    await user.click(await screen.findByRole("link", { name: "Estudo" }));

    const busy = await screen.findByRole("button", { name: "Gerando…" });
    expect(busy).toHaveAttribute("aria-disabled", "true");
    expect(screen.queryByRole("button", { name: "Gerar explicação" })).not.toBeInTheDocument();
    expect(screen.getByText(/A IA está preparando… leva até 1 minuto/)).toBeInTheDocument();

    await user.click(busy);
    expect(api.calls(STUDY_POST)).toHaveLength(1);

    await act(async () => held.resolve(STUDY));
    expect(await screen.findByRole("heading", { name: "O essencial" })).toBeInTheDocument();
  });

  it("quando o texto chega, ele vem numa folha e o foco vai para o título da folha; a região de estado anuncia", async () => {
    const held = deferred<typeof STUDY>();
    const api = fakeApi({ [STUDY_GET]: notGenerated(), [STUDY_POST]: () => held.promise });
    const { user } = await renderScreen(TOPIC, { api });
    await user.click(await screen.findByRole("button", { name: "Gerar explicação" }));
    await act(async () => held.resolve(STUDY));
    const heading = await screen.findByRole("heading", { name: "Explicação do tema" });
    expect(heading.closest("[data-magnet]")).not.toBeNull();
    expect(heading).toHaveAttribute("tabindex", "-1");
    await waitFor(() => expect(heading).toHaveFocus());
    expect(screen.getByRole("status")).toHaveTextContent("Pronto. O texto está abaixo.");
  });
});

describe("'Usar este plano' e 'Ensaiar' pedem confirmação quando trocam trabalho escrito", () => {
  it("'Usar este plano' com plano escrito: 'Manter o meu' não troca; 'Trocar o plano' troca", async () => {
    saveState({ ...freshState(), theme: "Outro tema", themeLabel: "Tema 9 (2018)", plan: SAVED_PLAN });
    const api = fakeApi({ [LESSON_GET]: LESSON });
    const { user } = await renderScreen(`${TOPIC}?view=aula`, { api });
    await user.click(await screen.findByRole("button", { name: "Usar este plano no simulado" }));

    const dialog = await screen.findByRole("dialog", { name: "Trocar o plano atual pelo da aula modelo?" });
    expect(dialog).toHaveTextContent("Não dá para desfazer");
    await user.click(screen.getByRole("button", { name: "Manter o meu" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(loadState().plan.objectives).toBe("Meu objetivo");
    expect(screen.queryByRole("heading", { name: SIMULADO })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Usar este plano no simulado" }));
    await user.click(await screen.findByRole("button", { name: "Trocar o plano" }));
    expect(await screen.findByRole("heading", { name: SIMULADO })).toBeInTheDocument();
    expect(loadState()).toMatchObject({ cut: LESSON.cut, plan: LESSON.plan, theme: "Gêneros textuais" });
  });

  it("'Usar este plano' sem nada escrito vai direto, sem perguntar", async () => {
    saveState({ ...freshState(), theme: "Gêneros textuais", themeLabel: "Tema 1 (2018)" });
    const api = fakeApi({ [LESSON_GET]: LESSON });
    const { user } = await renderScreen(`${TOPIC}?view=aula`, { api });
    await user.click(await screen.findByRole("button", { name: "Usar este plano no simulado" }));
    expect(await screen.findByRole("heading", { name: SIMULADO })).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(loadState().plan).toEqual(LESSON.plan);
  });

  it("'Ensaiar este tema' com outro tema e plano escrito pergunta; confirmar limpa o plano e o recorte", async () => {
    saveState({
      ...freshState(),
      theme: "Outro tema",
      themeLabel: "Tema 9 (2018)",
      plan: SAVED_PLAN,
      cut: "C",
    });
    const api = fakeApi({ [STUDY_GET]: STUDY });
    const { user } = await renderScreen(TOPIC, { api });
    await user.click(await screen.findByRole("button", { name: "Ensaiar este tema" }));
    await user.click(await screen.findByRole("button", { name: "Ensaiar sem o plano" }));
    expect(await screen.findByRole("heading", { name: SIMULADO })).toBeInTheDocument();
    expect(loadState()).toMatchObject({ theme: "Gêneros textuais", cut: "", plan: freshState().plan });
  });

  it("'Ensaiar este tema' do mesmo tema não pergunta e mantém o plano", async () => {
    saveState({ ...freshState(), theme: "Gêneros textuais", themeLabel: "Tema 1 (2018)", plan: SAVED_PLAN });
    const api = fakeApi({ [STUDY_GET]: STUDY });
    const { user } = await renderScreen(TOPIC, { api });
    await user.click(await screen.findByRole("button", { name: "Ensaiar este tema" }));
    expect(await screen.findByRole("heading", { name: SIMULADO })).toBeInTheDocument();
    expect(loadState().plan).toEqual(SAVED_PLAN);
  });
});

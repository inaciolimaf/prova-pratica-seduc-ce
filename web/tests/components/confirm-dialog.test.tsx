import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ConfirmDialog } from "../../src/components/ui";

describe("ConfirmDialog: a pergunta do produto, não window.confirm", () => {
  const props = {
    title: "Apagar o plano?",
    confirmLabel: "Apagar o plano",
    cancelLabel: "Manter o meu",
  };

  it("fechado não aparece; aberto mostra o título e os dois botões com o nome da ação", () => {
    const { rerender } = render(
      <ConfirmDialog {...props} open={false} onConfirm={() => {}} onCancel={() => {}}>
        Corpo
      </ConfirmDialog>,
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    rerender(
      <ConfirmDialog {...props} open onConfirm={() => {}} onCancel={() => {}}>
        Corpo
      </ConfirmDialog>,
    );
    expect(screen.getByRole("dialog", { name: "Apagar o plano?" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Manter o meu" })).toHaveFocus();
  });

  it("cada botão chama a sua resposta", async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(
      <ConfirmDialog {...props} open onConfirm={onConfirm} onCancel={onCancel}>
        Corpo
      </ConfirmDialog>,
    );
    await user.click(screen.getByRole("button", { name: "Apagar o plano" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole("button", { name: "Manter o meu" }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});

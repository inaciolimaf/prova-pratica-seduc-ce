import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ConfirmDialog } from "../../components/ui";
import { sendToRehearsal, type RehearsalHandoff } from "../../lib/handoff";

/** The question asked before a handoff replaces work: what it is about, and the two answers. */
export interface HandoverAsk {
  title: string;
  body: string;
  confirm: string;
  cancel: string;
}

interface Pending {
  handoff: RehearsalHandoff;
  ask: HandoverAsk;
}

/**
 * "Ensaiar" and "Usar este plano no simulado" send a theme to /simulado. When that would replace work the candidate
 * already wrote, the product's dialog asks first (there is no undo); otherwise it goes at once.
 */
export function useHandover() {
  const navigate = useNavigate();
  const [pending, setPending] = useState<Pending | null>(null);

  const go = (handoff: RehearsalHandoff) => {
    sendToRehearsal(handoff);
    void navigate({ to: "/simulado" });
  };

  const handOver = (handoff: RehearsalHandoff, replaces: boolean, ask: HandoverAsk) => {
    if (replaces) setPending({ handoff, ask });
    else go(handoff);
  };

  const dialog = (
    <ConfirmDialog
      open={pending !== null}
      title={pending?.ask.title ?? ""}
      confirmLabel={pending?.ask.confirm ?? ""}
      cancelLabel={pending?.ask.cancel ?? ""}
      onConfirm={() => {
        const next = pending;
        setPending(null);
        if (next) go(next.handoff);
      }}
      onCancel={() => setPending(null)}
    >
      <p>{pending?.ask.body}</p>
    </ConfirmDialog>
  );

  return { handOver, dialog };
}

/** The question of "Ensaiar" when another theme's plan or cut would go. */
export const THEME_ASK: HandoverAsk = {
  title: "Ensaiar este tema apaga o plano do tema anterior?",
  body: "O plano e o recorte que você escreveu para o tema anterior saem do simulado. Não dá para desfazer.",
  confirm: "Ensaiar sem o plano",
  cancel: "Manter o meu plano",
};

/** The question of "Usar este plano no simulado" when a plan or a cut is already written there. */
export const LESSON_ASK: HandoverAsk = {
  title: "Trocar o plano atual pelo da aula modelo?",
  body: "O recorte e o plano que estão no simulado saem, e entram os da aula modelo. Não dá para desfazer.",
  confirm: "Trocar o plano",
  cancel: "Manter o meu",
};

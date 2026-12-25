import { useRouter } from "@tanstack/react-router";
import { Board, BoardBody, BoardHeader, Ledge } from "../../components/board";
import { PasswordChangeForm } from "./PasswordChangeForm";

/** `/trocar-senha`: the first thing a person does after an admin creates or resets their account. */
export function ChangePasswordScreen() {
  const router = useRouter();
  return (
    <Board>
      <BoardHeader dateline="Prova prática SEDUC-CE 2026" title="Troque sua senha" />
      <BoardBody>
        <PasswordChangeForm submitLabel="Salvar nova senha" onDone={() => void router.history.push("/")} />
      </BoardBody>
      <Ledge>A senha inicial foi criada pelo administrador. Escolha uma senha só sua para continuar.</Ledge>
    </Board>
  );
}

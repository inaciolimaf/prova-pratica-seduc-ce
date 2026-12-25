import { useState } from "react";
import { Loading } from "../../components/States";
import { Board, BoardBody, BoardHeader, BoardSection, Ledge, Line, Written } from "../../components/board";
import { Note } from "../../components/ui";
import { roleLabel } from "./labels";
import { PasswordChangeForm } from "./PasswordChangeForm";
import { useAccount } from "./hooks";

/**
 * `/conta`: who is signed in, and the change of the own password. The facts are printed on the board (the app's
 * own values); name and e-mail belong to the admin.
 */
export function AccountScreen() {
  const { data: account } = useAccount();
  const [changed, setChanged] = useState(false);
  if (!account) return <Loading />;
  return (
    <Board>
      <BoardHeader
        dateline="Prova prática SEDUC-CE 2026"
        title="Minha conta"
        facts={
          <>
            <Written label="Nome" ink="print">
              {account.name}
            </Written>
            <Written label="E-mail" ink="print">
              <span className="break-all">{account.email}</span>
            </Written>
            <Written label="Tipo de conta" ink="print">
              {roleLabel(account.role)}
            </Written>
          </>
        }
      />
      <BoardBody>
        <Line />
        <BoardSection title="Trocar senha" titleId="trocar-senha">
          {changed && (
            <Note tone="green">Senha trocada. As outras sessões foram encerradas; esta continua aberta.</Note>
          )}
          <PasswordChangeForm submitLabel="Salvar nova senha" onDone={() => setChanged(true)} />
        </BoardSection>
      </BoardBody>
      <Ledge>
        Seus dados e a sua senha. Para mudar o nome, o e-mail ou o tipo de conta, fale com o administrador.
      </Ledge>
    </Board>
  );
}

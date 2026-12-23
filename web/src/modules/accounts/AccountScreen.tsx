import { useState } from "react";
import { Card, Note } from "../../components/ui";
import { Loading } from "../../components/States";
import { roleLabel } from "./labels";
import { PasswordChangeForm } from "./PasswordChangeForm";
import { useAccount } from "./hooks";

/** `/conta`: who is signed in, and the change of the own password. Name and e-mail belong to the admin. */
export function AccountScreen() {
  const { data: account } = useAccount();
  const [changed, setChanged] = useState(false);
  if (!account) return <Loading />;
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-[1.7rem] font-extrabold">Minha conta</h1>
        <p className="mt-1 text-muted">Seus dados e a sua senha.</p>
      </div>
      <Card>
        <dl className="grid gap-3 sm:grid-cols-[max-content_1fr] sm:gap-x-6">
          <dt className="font-bold text-muted">Nome</dt>
          <dd className="text-ink">{account.name}</dd>
          <dt className="font-bold text-muted">E-mail</dt>
          <dd className="break-all text-ink">{account.email}</dd>
          <dt className="font-bold text-muted">Tipo de conta</dt>
          <dd className="text-ink">{roleLabel(account.role)}</dd>
        </dl>
        <p className="mt-4 text-[0.92rem] text-muted">
          Para mudar o nome, o e-mail ou o tipo de conta, fale com o administrador.
        </p>
      </Card>
      <section aria-labelledby="trocar-senha" className="flex flex-col gap-4">
        <h2 id="trocar-senha" className="font-display text-[1.25rem] font-bold">
          Trocar senha
        </h2>
        {changed && (
          <Note tone="green">Senha trocada. As outras sessões foram encerradas; esta continua aberta.</Note>
        )}
        <Card>
          <PasswordChangeForm submitLabel="Salvar nova senha" onDone={() => setChanged(true)} />
        </Card>
      </section>
    </div>
  );
}

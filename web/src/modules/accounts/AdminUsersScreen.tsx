import { useState } from "react";
import { Empty, ErrorView, Loading, SkeletonRows } from "../../components/States";
import { Button, Note } from "../../components/ui";
import { useAccount, useAdminUsers } from "./hooks";
import { NewUserForm } from "./NewUserForm";
import { UsersTable } from "./UsersTable";

/**
 * `/admin/usuarios`, for the administrator only: the list, the new-user form, and the actions of each row. The
 * server checks the role on every call too; this screen only does not show what the person may not use.
 */
export function AdminUsersScreen() {
  const { data: me } = useAccount();
  const isAdmin = me?.role === "admin";
  const users = useAdminUsers(isAdmin);
  const [adding, setAdding] = useState(false);
  const [status, setStatus] = useState("");

  if (!me) return <Loading />;
  if (!isAdmin) {
    return (
      <div className="flex flex-col gap-3">
        <h1 className="font-display text-[1.7rem] font-extrabold">Usuários</h1>
        <Note tone="red">
          Você está sem permissão para ver esta página. Só o administrador cria e gerencia as contas.
        </Note>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[1.7rem] font-extrabold">Usuários</h1>
          <p className="mt-1 text-muted">Quem usa o ensaio. Cada pessoa entra com o próprio e-mail.</p>
        </div>
        {/* One solid primary per screen: while the form is open, "Fechar cadastro" is the quiet one. */}
        <Button
          variant={adding ? "outline" : "primary"}
          aria-expanded={adding}
          onClick={() => setAdding((open) => !open)}
        >
          {adding ? "Fechar cadastro" : "Novo usuário"}
        </Button>
      </div>
      <p role="status" className="text-[0.95rem] text-ink">
        {status}
      </p>
      {adding && (
        <NewUserForm
          onCreated={(name) => {
            setStatus(`Conta de ${name} criada. A pessoa troca a senha no primeiro acesso.`);
            setAdding(false);
          }}
        />
      )}
      {users.isPending && <SkeletonRows label="Carregando os usuários…" />}
      {users.isError && <ErrorView error={users.error} onRetry={() => void users.refetch()} />}
      {users.data && users.data.length === 0 && (
        <Empty title="Ainda não há ninguém cadastrado.">
          Cadastre a primeira pessoa com o botão Novo usuário.
        </Empty>
      )}
      {users.data && users.data.length > 0 && <UsersTable users={users.data} me={me} onStatus={setStatus} />}
    </div>
  );
}

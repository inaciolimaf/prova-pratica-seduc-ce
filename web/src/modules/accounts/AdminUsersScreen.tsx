import { useState } from "react";
import { Empty, ErrorView, Loading, SkeletonRows } from "../../components/States";
import { Board, BoardBody, BoardHeader, Ledge, Line, Written } from "../../components/board";
import { Wipe } from "../../components/motion";
import { Button, Note } from "../../components/ui";
import { useAccount, useAdminUsers } from "./hooks";
import { NewUserForm } from "./NewUserForm";
import { UsersTable } from "./UsersTable";

/**
 * `/admin/usuarios`, for the administrator only: the staff room. One board with the facts of the team, the new-user
 * sheet, and the table (a tool, so it keeps its table). The server checks the role on every call too; this screen
 * only does not show what the person may not use.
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
      <Board>
        <BoardHeader dateline="Prova prática SEDUC-CE 2026" title="Usuários" />
        <BoardBody>
          <Note tone="red">
            Você está sem permissão para ver esta página. Só o administrador cria e gerencia as contas.
          </Note>
        </BoardBody>
      </Board>
    );
  }

  const list = users.data ?? [];
  const active = list.filter((person) => person.active).length;

  return (
    <Board>
      <BoardHeader
        dateline="Prova prática SEDUC-CE 2026, equipe"
        title="Usuários"
        facts={
          users.data && (
            <>
              <Written label="Pessoas" ink="print">
                {list.length}
              </Written>
              <Written label="Ativas" ink="print">
                {active}
              </Written>
            </>
          )
        }
      />
      <BoardBody>
        <div>
          {/* One solid primary per screen: while the sheet is open, "Fechar cadastro" is the quiet one. */}
          <Button
            variant={adding ? "outline" : "primary"}
            aria-expanded={adding}
            onClick={() => setAdding((open) => !open)}
          >
            {adding ? "Fechar cadastro" : "Novo usuário"}
          </Button>
        </div>
        {adding && (
          <NewUserForm
            onCreated={(name) => {
              setStatus(`Conta de ${name} criada. A pessoa troca a senha no primeiro acesso.`);
              setAdding(false);
            }}
          />
        )}
        <div role="status" className="text-body text-ink">
          <Wipe version={status}>{status}</Wipe>
        </div>
        <Line />
        {users.isPending && <SkeletonRows label="Carregando os usuários…" />}
        {users.isError && <ErrorView error={users.error} onRetry={() => void users.refetch()} />}
        {users.data && users.data.length === 0 && (
          <Empty title="Ainda não há ninguém cadastrado.">
            Cadastre a primeira pessoa com o botão Novo usuário.
          </Empty>
        )}
        {users.data && users.data.length > 0 && (
          <UsersTable users={users.data} me={me} onStatus={setStatus} />
        )}
      </BoardBody>
      <Ledge>Quem usa o ensaio. Cada pessoa entra com o próprio e-mail.</Ledge>
    </Board>
  );
}

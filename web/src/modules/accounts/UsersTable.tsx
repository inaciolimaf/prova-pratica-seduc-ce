import { Fragment, useState } from "react";
import type { Account, AdminUser } from "../../api/accounts-types";
import { errorMessage } from "../../api/client";
import { Button, Table, TD, TH } from "../../components/ui";
import { formatDateTime } from "../../lib/formatting";
import { generatePassword, passwordError } from "../../lib/password";
import { useResetPassword, useUpdateUser } from "./hooks";
import { ROLE_LABEL } from "./labels";
import { FormAlert } from "./messages";
import { PasswordField } from "./PasswordField";
import { selfLockReason } from "./rules";

interface TableProps {
  users: AdminUser[];
  me: Account;
  /** Tells the screen's status line what happened ("Ana foi desativada."). */
  onStatus: (message: string) => void;
}

/** The users, one row each: name, e-mail, type, state, last sign-in and the actions. Only one reset panel is open. */
export function UsersTable({ users, me, onStatus }: TableProps) {
  const [resetting, setResetting] = useState<number | null>(null);
  return (
    <Table label="Usuários cadastrados">
      <thead>
        <tr>
          <th scope="col" className={TH}>
            Nome
          </th>
          <th scope="col" className={TH}>
            E-mail
          </th>
          <th scope="col" className={TH}>
            Tipo
          </th>
          <th scope="col" className={TH}>
            Situação
          </th>
          <th scope="col" className={TH}>
            Último acesso
          </th>
          <th scope="col" className={TH}>
            Ações
          </th>
        </tr>
      </thead>
      <tbody>
        {users.map((user) => (
          <Fragment key={user.id}>
            <UserRow
              user={user}
              me={me}
              onStatus={onStatus}
              resetOpen={resetting === user.id}
              onToggleReset={() => setResetting(resetting === user.id ? null : user.id)}
            />
            {resetting === user.id && (
              <tr>
                <td colSpan={6} className={TD}>
                  <ResetPanel
                    user={user}
                    onStatus={onStatus}
                    onDone={() => setResetting(null)}
                    onCancel={() => setResetting(null)}
                  />
                </td>
              </tr>
            )}
          </Fragment>
        ))}
      </tbody>
    </Table>
  );
}

interface RowProps {
  user: AdminUser;
  me: Account;
  onStatus: (message: string) => void;
  resetOpen: boolean;
  onToggleReset: () => void;
}

function UserRow({ user, me, onStatus, resetOpen, onToggleReset }: RowProps) {
  const update = useUpdateUser();
  const lock = selfLockReason(user, me);
  const nextRole = user.role === "admin" ? "user" : "admin";

  const toggleActive = () =>
    update.mutate(
      { id: user.id, active: !user.active },
      {
        onSuccess: () =>
          onStatus(user.active ? `${user.name} foi desativado(a).` : `${user.name} foi reativado(a).`),
      },
    );

  const changeRole = () =>
    update.mutate(
      { id: user.id, role: nextRole },
      { onSuccess: () => onStatus(`${user.name} agora é ${ROLE_LABEL[nextRole].toLowerCase()}.`) },
    );

  return (
    <tr>
      <td className={TD}>
        {user.name}
        {lock && <span className="block text-[0.84rem] text-muted">(você)</span>}
      </td>
      <td className={`${TD} break-all`}>{user.email}</td>
      <td className={TD}>{ROLE_LABEL[user.role]}</td>
      <td className={TD}>{user.active ? "Ativa" : "Desativada"}</td>
      <td className={TD}>{user.lastLoginAt ? formatDateTime(user.lastLoginAt) : "Nunca entrou"}</td>
      <td className={TD}>
        <div className="flex min-w-[12rem] flex-col gap-2">
          <Button variant="outline" aria-expanded={resetOpen} onClick={onToggleReset}>
            Redefinir senha
          </Button>
          <Button
            variant="outline"
            disabled={lock !== null}
            loading={update.isPending}
            onClick={toggleActive}
          >
            {user.active ? "Desativar" : "Reativar"}
          </Button>
          <Button variant="outline" disabled={lock !== null} onClick={changeRole}>
            {user.role === "admin" ? "Tornar usuário" : "Tornar administrador"}
          </Button>
          {lock && <p className="text-[0.84rem] text-muted">{lock}</p>}
          {update.isError && <FormAlert message={errorMessage(update.error)} />}
        </div>
      </td>
    </tr>
  );
}

interface ResetProps {
  user: AdminUser;
  onStatus: (message: string) => void;
  onDone: () => void;
  onCancel: () => void;
}

/** A new initial password for one person: typed or generated, copied to send. They change it at the next sign-in. */
function ResetPanel({ user, onStatus, onDone, onCancel }: ResetProps) {
  const reset = useResetPassword();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const submit = () => {
    const rule = passwordError(password);
    setError(rule);
    if (rule) return;
    reset.mutate(
      { id: user.id, password },
      {
        onSuccess: () => {
          onStatus(`Senha de ${user.name} redefinida. Ela troca a senha no próximo acesso.`);
          onDone();
        },
      },
    );
  };

  return (
    <form
      className="grid gap-4"
      noValidate
      aria-label={`Redefinir a senha de ${user.name}`}
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <PasswordField
        label={`Nova senha inicial para ${user.name}`}
        hint="Envie esta senha à pessoa. Ela precisará trocá-la no próximo acesso."
        value={password}
        onChange={setPassword}
        autoComplete="off"
        error={error}
        onGenerate={() => setPassword(generatePassword())}
        copyable
      />
      {reset.isError && <FormAlert message={errorMessage(reset.error)} />}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" variant="primary" loading={reset.isPending}>
          Salvar nova senha
        </Button>
        <Button variant="outline" onClick={onCancel}>
          Cancelar
        </Button>
      </div>
    </form>
  );
}

import { Fragment, useEffect, useState, type ReactNode } from "react";
import type { Account, AdminUser } from "../../api/accounts-types";
import { errorMessage } from "../../api/client";
import { Button, Table, TD, TD_WRAP, TH } from "../../components/ui";
import { formatDateTime } from "../../lib/formatting";
import { generatePassword, passwordError } from "../../lib/password";
import { useResetPassword, useUpdateUser } from "./hooks";
import { ROLE_LABEL } from "./labels";
import { FormAlert } from "./messages";
import { PasswordField } from "./PasswordField";
import { selfLockReason } from "./rules";

/** Below this width the users are cards, not a table: six columns cannot fit beside each other. */
const NARROW = "(max-width: 1023px)";

/** Whether the screen is narrower than `NARROW`. Without `matchMedia` (tests, old browsers) it is the table. */
function useNarrow(): boolean {
  const [narrow, setNarrow] = useState(() => window.matchMedia?.(NARROW).matches ?? false);
  useEffect(() => {
    if (!window.matchMedia) return;
    const query = window.matchMedia(NARROW);
    const onChange = () => setNarrow(query.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);
  return narrow;
}

/** An e-mail with a line-break point after each `@` and `.`: it wraps between the parts of the address. */
function breakable(email: string): ReactNode {
  const parts = email.split(/(?<=[@.])/);
  return parts.map((part, index) => (
    <Fragment key={index}>
      {part}
      {index < parts.length - 1 && <wbr />}
    </Fragment>
  ));
}

interface TableProps {
  users: AdminUser[];
  me: Account;
  /** Tells the screen's status line what happened ("Ana foi desativada."). */
  onStatus: (message: string) => void;
}

/** The users: a table from `lg`, one card per person below it. Only one reset panel is open at a time. */
export function UsersTable({ users, me, onStatus }: TableProps) {
  const [resetting, setResetting] = useState<number | null>(null);
  const narrow = useNarrow();
  const toggleReset = (id: number) => setResetting(resetting === id ? null : id);
  const closeReset = () => setResetting(null);

  if (narrow) {
    return (
      <ul aria-label="Usuários cadastrados" className="grid gap-3">
        {users.map((user) => (
          <li key={user.id} className="rounded-xl border border-line bg-board p-4">
            <UserCard
              user={user}
              me={me}
              onStatus={onStatus}
              resetOpen={resetting === user.id}
              onToggleReset={() => toggleReset(user.id)}
              onCloseReset={closeReset}
            />
          </li>
        ))}
      </ul>
    );
  }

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
            <tr>
              <td className={TD}>
                {user.name}
                {selfLockReason(user, me) && <span className="block text-[0.84rem] text-muted">(você)</span>}
              </td>
              <td className={TD_WRAP}>{breakable(user.email)}</td>
              <td className={TD}>{ROLE_LABEL[user.role]}</td>
              <td className={TD}>{user.active ? "Ativa" : "Desativada"}</td>
              <td className={TD}>{user.lastLoginAt ? formatDateTime(user.lastLoginAt) : "Nunca entrou"}</td>
              <td className={TD}>
                <UserActions
                  user={user}
                  me={me}
                  onStatus={onStatus}
                  resetOpen={resetting === user.id}
                  onToggleReset={() => toggleReset(user.id)}
                />
              </td>
            </tr>
            {resetting === user.id && (
              <tr>
                <td colSpan={6} className={TD}>
                  <ResetPanel user={user} onStatus={onStatus} onDone={closeReset} onCancel={closeReset} />
                </td>
              </tr>
            )}
          </Fragment>
        ))}
      </tbody>
    </Table>
  );
}

interface ActionsProps {
  user: AdminUser;
  me: Account;
  onStatus: (message: string) => void;
  resetOpen: boolean;
  onToggleReset: () => void;
}

/**
 * The actions of one person, shared by the table row and the card. "Redefinir senha" comes first; the two changes of
 * the account sit beside it, and a warning says why the own account cannot change.
 */
function UserActions({ user, me, onStatus, resetOpen, onToggleReset }: ActionsProps) {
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
    <div className="flex min-w-[15rem] flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        <Button className="px-3" aria-expanded={resetOpen} onClick={onToggleReset}>
          Redefinir senha
        </Button>
        <Button className="px-3" disabled={lock !== null} loading={update.isPending} onClick={toggleActive}>
          {user.active ? "Desativar" : "Reativar"}
        </Button>
        <Button className="px-3" disabled={lock !== null} onClick={changeRole}>
          {user.role === "admin" ? "Tornar usuário" : "Tornar administrador"}
        </Button>
      </div>
      {lock && <p className="text-[0.84rem] text-muted">{lock}</p>}
      {update.isError && <FormAlert message={errorMessage(update.error)} />}
    </div>
  );
}

interface CardProps extends Omit<ActionsProps, "resetOpen"> {
  resetOpen: boolean;
  onCloseReset: () => void;
}

/** One person on a narrow screen: the name and e-mail first, the facts, then the same actions and the reset panel. */
function UserCard({ user, me, onStatus, resetOpen, onToggleReset, onCloseReset }: CardProps) {
  const lock = selfLockReason(user, me);
  return (
    <article aria-label={user.name} className="flex flex-col gap-3">
      <div>
        <p className="font-bold text-ink">
          {user.name}
          {lock && <span className="ml-1.5 font-normal text-muted">(você)</span>}
        </p>
        <p className="text-ink [overflow-wrap:anywhere]">{breakable(user.email)}</p>
      </div>
      <dl className="grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1 text-[0.94rem]">
        <dt className="text-muted">Tipo</dt>
        <dd className="text-ink">{ROLE_LABEL[user.role]}</dd>
        <dt className="text-muted">Situação</dt>
        <dd className="text-ink">{user.active ? "Ativa" : "Desativada"}</dd>
        <dt className="text-muted">Último acesso</dt>
        <dd className="text-ink">{user.lastLoginAt ? formatDateTime(user.lastLoginAt) : "Nunca entrou"}</dd>
      </dl>
      <UserActions
        user={user}
        me={me}
        onStatus={onStatus}
        resetOpen={resetOpen}
        onToggleReset={onToggleReset}
      />
      {resetOpen && (
        <ResetPanel user={user} onStatus={onStatus} onDone={onCloseReset} onCancel={onCloseReset} />
      )}
    </article>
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

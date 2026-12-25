import { Fragment, useEffect, useState, type ReactNode } from "react";
import type { Account, AdminUser } from "../../api/accounts-types";
import { TD, TD_WRAP, TH } from "../../components/ui";
import { formatDateTime } from "../../lib/formatting";
import { ResetPanel } from "./ResetPanel";
import { ROLE_LABEL } from "./labels";
import { selfLockReason } from "./rules";
import { UserActions } from "./UserActions";

/** Below this width the users are rows, not a table: six columns cannot fit beside each other. */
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

/** The users: a table from `lg` (inside the board, no box of its own), one row per person below it. */
export function UsersTable({ users, me, onStatus }: TableProps) {
  const [resetting, setResetting] = useState<number | null>(null);
  const narrow = useNarrow();
  const toggleReset = (id: number) => setResetting(resetting === id ? null : id);
  const closeReset = () => setResetting(null);

  if (narrow) {
    return (
      <ul aria-label="Usuários cadastrados" className="users-people">
        {users.map((user) => (
          <li key={user.id} className="users-person">
            <PersonRow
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
    <div className="users-table-wrap">
      <table aria-label="Usuários cadastrados" className="users-table">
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
                  {selfLockReason(user, me) && (
                    <span className="block text-[0.84rem] text-muted">(você)</span>
                  )}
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
      </table>
    </div>
  );
}

interface PersonRowProps {
  user: AdminUser;
  me: Account;
  onStatus: (message: string) => void;
  resetOpen: boolean;
  onToggleReset: () => void;
  onCloseReset: () => void;
}

/** One person below 1024 px: the name and e-mail first, the facts, then the same actions and the reset panel. */
function PersonRow({ user, me, onStatus, resetOpen, onToggleReset, onCloseReset }: PersonRowProps) {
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
      <dl className="grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1 text-small">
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

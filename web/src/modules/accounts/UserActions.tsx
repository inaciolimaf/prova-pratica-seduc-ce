import type { Account, AdminUser } from "../../api/accounts-types";
import { errorMessage } from "../../api/client";
import { Button } from "../../components/ui";
import { ROLE_LABEL } from "./labels";
import { FormAlert } from "./messages";
import { selfLockReason } from "./rules";
import { useUpdateUser } from "./hooks";

export interface UserActionsProps {
  user: AdminUser;
  me: Account;
  /** Tells the screen's status line what happened ("Ana foi desativada."). */
  onStatus: (message: string) => void;
  resetOpen: boolean;
  onToggleReset: () => void;
}

/**
 * The actions of one person, shared by the table row and the row below 1024 px. "Redefinir senha" comes first; the
 * two changes of the account sit beside it. Deactivating is destructive (`danger`). A warning says why the own
 * account cannot change.
 */
export function UserActions({ user, me, onStatus, resetOpen, onToggleReset }: UserActionsProps) {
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
        <Button
          className="px-3"
          variant={user.active ? "danger" : "outline"}
          disabled={lock !== null}
          loading={update.isPending}
          onClick={toggleActive}
        >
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

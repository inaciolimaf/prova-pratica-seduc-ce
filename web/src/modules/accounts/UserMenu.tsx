import { Link, useRouter } from "@tanstack/react-router";
import { useId, useRef, useState } from "react";
import type { Account } from "../../api/accounts-types";
import { AccountIcon, ChevronIcon, SignOutIcon, UsersIcon } from "../../components/icons";
import { useLogout } from "./hooks";

const ITEM = "account-menu-item";

/**
 * The person's name in the header, with "Minha conta", "Usuários" (admins only) and "Sair". Escape closes it and
 * gives the focus back to the name; leaving it with the keyboard closes it too.
 */
export function UserMenu({
  account,
  placement = "down",
  onNavigate,
}: {
  account: Account;
  /** Where the menu opens: under the name, or above it (the foot of the rail and of the drawer). */
  placement?: "down" | "up";
  /** Called after a link is followed, so the phone's drawer closes with the menu. */
  onNavigate?: () => void;
}) {
  const router = useRouter();
  const logout = useLogout();
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const trigger = useRef<HTMLButtonElement>(null);

  const close = () => setOpen(false);
  const follow = () => {
    close();
    onNavigate?.();
  };
  const signOut = () =>
    logout.mutate(undefined, { onSettled: () => void router.navigate({ to: "/entrar" }) });

  return (
    <div
      className="relative"
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !open) return;
        close();
        trigger.current?.focus();
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) close();
      }}
    >
      <button
        ref={trigger}
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((current) => !current)}
        className="account-trigger"
      >
        <AccountIcon className="size-5 text-muted" />
        <span className="truncate">{account.name}</span>
        <ChevronIcon
          className={`ml-auto size-4 text-muted ${open === (placement === "down") ? "-rotate-90" : "rotate-90"}`}
        />
      </button>
      {open && (
        <ul id={menuId} aria-label="Conta" className="account-menu" data-placement={placement}>
          <li>
            <Link to="/conta" className={ITEM} onClick={follow}>
              <AccountIcon />
              Minha conta
            </Link>
          </li>
          {account.role === "admin" && (
            <li>
              <Link to="/admin/usuarios" className={ITEM} onClick={follow}>
                <UsersIcon />
                Usuários
              </Link>
            </li>
          )}
          <li className="account-menu-sep">
            <button type="button" className={ITEM} onClick={signOut} disabled={logout.isPending}>
              <SignOutIcon />
              Sair
            </button>
          </li>
        </ul>
      )}
    </div>
  );
}

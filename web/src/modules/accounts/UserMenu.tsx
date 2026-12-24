import { Link, useRouter } from "@tanstack/react-router";
import { useId, useRef, useState } from "react";
import type { Account } from "../../api/accounts-types";
import { useLogout } from "./hooks";

const ITEM =
  "block w-full rounded-md px-3 py-2 text-left font-bold text-ink no-underline hover:bg-marker-soft " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

/**
 * The person's name in the header, with "Minha conta", "Usuários" (admins only) and "Sair". Escape closes it and
 * gives the focus back to the name; leaving it with the keyboard closes it too.
 */
export function UserMenu({ account }: { account: Account }) {
  const router = useRouter();
  const logout = useLogout();
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const trigger = useRef<HTMLButtonElement>(null);

  const close = () => setOpen(false);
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
        className="inline-flex min-h-11 max-w-[11rem] items-center gap-1.5 rounded-full border border-line px-3 py-1.5 font-bold text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        <span className="truncate">{account.name}</span>
        <span aria-hidden>▾</span>
      </button>
      {open && (
        <ul
          id={menuId}
          aria-label="Conta"
          className="absolute right-0 z-20 mt-2 grid min-w-[12rem] gap-1 rounded-lg border border-line bg-board p-2"
        >
          <li>
            <Link to="/conta" className={ITEM} onClick={close}>
              Minha conta
            </Link>
          </li>
          {account.role === "admin" && (
            <li>
              <Link to="/admin/usuarios" className={ITEM} onClick={close}>
                Usuários
              </Link>
            </li>
          )}
          <li className="mt-1 border-t border-line pt-1">
            <button type="button" className={ITEM} onClick={signOut} disabled={logout.isPending}>
              Sair
            </button>
          </li>
        </ul>
      )}
    </div>
  );
}

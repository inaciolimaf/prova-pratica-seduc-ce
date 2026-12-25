import { useEffect, useRef } from "react";
import type { Account } from "../../api/accounts-types";
import { CloseIcon } from "../../components/icons";
import { UserMenu } from "../accounts";
import { NavGroups, Wordmark } from "./Navigation";

/**
 * The navigation of the phone: the same groups as the desktop rail in a native `<dialog>` (focus trapped, Esc
 * closes, focus back to the menu button). Its content is mounted only while it is open.
 */
export function NavDrawer({
  open,
  account,
  onClose,
}: {
  open: boolean;
  account: Account | undefined;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.hasAttribute("open")) {
      if (typeof dialog.showModal === "function") dialog.showModal();
      else dialog.setAttribute("open", "");
    } else if (!open && dialog.hasAttribute("open")) {
      if (typeof dialog.close === "function") dialog.close();
      else dialog.removeAttribute("open");
    }
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-label="Menu"
      className="nav-drawer"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      {open && (
        <div className="nav-drawer-panel drawer-in">
          <div className="flex items-center justify-between gap-3">
            <Wordmark />
            <button type="button" className="icon-button" aria-label="Fechar menu" onClick={onClose}>
              <CloseIcon />
            </button>
          </div>
          <NavGroups onNavigate={onClose} />
          {account && (
            <div className="rail-foot">
              <UserMenu account={account} placement="up" onNavigate={onClose} />
            </div>
          )}
        </div>
      )}
    </dialog>
  );
}

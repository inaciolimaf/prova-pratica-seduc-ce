import { useEffect, useRef, useState } from "react";
import { Outlet, useRouterState } from "@tanstack/react-router";
import { MenuIcon } from "../../components/icons";
import { themeLabelFor, topicFromPath } from "../../lib/topicKeys";
import { useAccount, UserMenu } from "../accounts";
import { NavDrawer } from "./Drawer";
import { NavGroups, TABS, Wordmark } from "./Navigation";

export { TABS };

const APP_NAME = "Ensaio da Prova Prática SEDUC-CE";

/** The screens of the accounts that have no navigation: the sign-in and the forced change show the brand only. */
const BARE_PATHS: readonly string[] = ["/entrar", "/trocar-senha"];

/** The document titles of the account screens (outside the navigation). */
const ACCOUNT_TITLES: Record<string, string> = {
  "/entrar": "Entrar",
  "/trocar-senha": "Trocar senha",
  "/conta": "Minha conta",
  "/admin/usuarios": "Usuários",
};

/** The document title of a path: the screen's title, the topic's subject and theme, or the app's name. */
export function titleFor(pathname: string): string {
  const tab = TABS.find((item) => item.to === pathname);
  if (tab) return `${tab.title} · ${APP_NAME}`;
  const account = ACCOUNT_TITLES[pathname];
  if (account) return `${account} · ${APP_NAME}`;
  const topic = topicFromPath(pathname);
  if (topic) return `${topic.subject} · ${themeLabelFor(topic.kind, topic.index)} · ${APP_NAME}`;
  return APP_NAME;
}

/** A route change names the page and moves the focus to the screen's `h1` (or to `main` while it has none). */
function useRouteFocus(main: React.RefObject<HTMLElement | null>, pathname: string, status: string) {
  const focused = useRef<string | null>(null);
  useEffect(() => {
    document.title = titleFor(pathname);
    // The screen of a new path is lazy: the focus waits until the router is idle, so the screen's title is there.
    if (status !== "idle") return;
    if (focused.current === null) {
      focused.current = pathname;
      return;
    }
    if (focused.current === pathname) return;
    focused.current = pathname;
    const heading = main.current?.querySelector("h1");
    if (heading) {
      heading.tabIndex = -1;
      heading.focus();
    } else {
      main.current?.focus();
    }
  }, [main, pathname, status]);
}

/**
 * The room around the board: a rail with the navigation on the desktop, a 52 px bar with a menu on the phone, and
 * the screen's board.
 */
export function Shell() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const status = useRouterState({ select: (state) => state.status });
  const main = useRef<HTMLElement>(null);
  const [drawer, setDrawer] = useState(false);
  const bare = BARE_PATHS.includes(pathname);
  const { data: account } = useAccount(pathname !== "/entrar");
  useRouteFocus(main, pathname, status);

  return (
    <div className="shell" data-bare={bare ? "" : undefined}>
      <a href="#conteudo" className="skip-link">
        Pular para o conteúdo
      </a>
      {!bare && (
        <aside className="rail">
          <Wordmark />
          <NavGroups />
          {account && (
            <div className="rail-foot">
              <UserMenu account={account} placement="up" />
            </div>
          )}
        </aside>
      )}
      {!bare && (
        <header className="topbar">
          <Wordmark />
          <button
            type="button"
            className="icon-button"
            aria-label="Abrir menu"
            aria-expanded={drawer}
            onClick={() => setDrawer(true)}
          >
            <MenuIcon />
          </button>
          <NavDrawer open={drawer} account={account} onClose={() => setDrawer(false)} />
        </header>
      )}
      <main id="conteudo" ref={main} tabIndex={-1} className="shell-main">
        <Outlet />
      </main>
    </div>
  );
}

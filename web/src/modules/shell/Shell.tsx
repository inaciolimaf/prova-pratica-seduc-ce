import { useEffect, useRef } from "react";
import { Link, Outlet, useRouterState } from "@tanstack/react-router";
import { themeLabelFor, topicFromPath } from "../../lib/topicKeys";
import { useAccount, UserMenu } from "../accounts";

const APP_NAME = "Ensaio da Prova Prática SEDUC-CE";

/** The screens of the accounts that have no tabs: the sign-in and the forced change show the brand only. */
const BARE_PATHS: readonly string[] = ["/entrar", "/trocar-senha"];

/** The document titles of the account screens (outside the tabs). */
const ACCOUNT_TITLES: Record<string, string> = {
  "/entrar": "Entrar",
  "/trocar-senha": "Trocar senha",
  "/conta": "Minha conta",
  "/admin/usuarios": "Usuários",
};

/**
 * The tabs of the header: the starting path first, then the legacy four and "Treinos". The titles are the document
 * titles of each tab. The row wraps on a narrow screen (no sideways scroll).
 */
export const TABS = [
  { to: "/comecar", label: "Primeiros passos", title: "Primeiros passos" },
  { to: "/", label: "Como funciona", title: "Como funciona" },
  { to: "/temas", label: "Temas", title: "Temas por disciplina" },
  { to: "/simulado", label: "Simulado", title: "Simulado" },
  { to: "/treinos", label: "Treinos", title: "Treinos de fala" },
  { to: "/historico", label: "Histórico", title: "Seus ensaios" },
] as const;

/** The document title of a path: the tab's title, the topic's subject and theme, or the app's name. */
export function titleFor(pathname: string): string {
  const tab = TABS.find((item) => item.to === pathname);
  if (tab) return `${tab.title} · ${APP_NAME}`;
  const account = ACCOUNT_TITLES[pathname];
  if (account) return `${account} · ${APP_NAME}`;
  const topic = topicFromPath(pathname);
  if (topic) return `${topic.subject} · ${themeLabelFor(topic.kind, topic.index)} · ${APP_NAME}`;
  return APP_NAME;
}

/**
 * The header, the tabs and the screen. A route change names the page and moves the focus to the screen's `h1` (or to
 * the main region when the screen has none yet), so a screen reader starts at its title.
 */
export function Shell() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const status = useRouterState({ select: (state) => state.status });
  const main = useRef<HTMLElement>(null);
  const focused = useRef<string | null>(null);
  const bare = BARE_PATHS.includes(pathname);
  const { data: account } = useAccount(pathname !== "/entrar");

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
  }, [pathname, status]);

  return (
    <>
      <a href="#conteudo" className="skip-link">
        Pular para o conteúdo
      </a>
      <header className="sticky top-0 z-10 border-b border-line bg-board">
        <div className="mx-auto flex max-w-[820px] flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3">
          <div className="font-display text-[1.15rem] leading-tight font-extrabold tracking-tight">
            Ensaio da Prova Prática
            <small className="block font-body text-[0.78rem] font-normal text-muted">
              Professor SEDUC-CE · CEV/UECE
            </small>
          </div>
          {account && !bare && (
            <div className="ml-auto">
              <UserMenu account={account} />
            </div>
          )}
          {!bare && (
            <nav
              aria-label="Seções"
              className="order-last -mx-1 flex w-full items-center gap-1 overflow-x-auto px-1 whitespace-nowrap sm:order-none sm:ml-auto sm:w-auto sm:overflow-visible"
            >
              {TABS.map((tab) => (
                <Link
                  key={tab.to}
                  to={tab.to}
                  activeOptions={{ exact: true }}
                  activeProps={{ "aria-current": "page", className: "bg-marker-soft text-marker" }}
                  className="shrink-0 rounded-full px-3 py-1.5 text-[0.92rem] font-bold text-muted no-underline hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                >
                  {tab.label}
                </Link>
              ))}
            </nav>
          )}
        </div>
      </header>
      <main
        id="conteudo"
        ref={main}
        tabIndex={-1}
        className="mx-auto max-w-[820px] px-4 pt-7 pb-20 focus:outline-none"
      >
        <Outlet />
      </main>
    </>
  );
}

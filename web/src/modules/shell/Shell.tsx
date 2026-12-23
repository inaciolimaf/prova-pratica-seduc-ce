import { useEffect, useRef } from "react";
import { Link, Outlet, useRouterState } from "@tanstack/react-router";

const APP_NAME = "Ensaio da Prova Prática SEDUC-CE";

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

export function titleFor(pathname: string): string {
  const tab = TABS.find((item) => item.to === pathname);
  return tab ? `${tab.title} · ${APP_NAME}` : APP_NAME;
}

/** The header, the tabs and the screen. A route change moves the focus to the screen and names the page. */
export function Shell() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const main = useRef<HTMLElement>(null);
  const first = useRef(true);

  useEffect(() => {
    document.title = titleFor(pathname);
    if (first.current) {
      first.current = false;
      return;
    }
    main.current?.focus();
  }, [pathname]);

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
          <nav aria-label="Seções" className="ml-auto flex flex-wrap gap-1">
            {TABS.map((tab) => (
              <Link
                key={tab.to}
                to={tab.to}
                activeOptions={{ exact: true }}
                activeProps={{ "aria-current": "page", className: "bg-marker-soft text-marker" }}
                className="rounded-full px-3 py-1.5 text-[0.92rem] font-bold text-muted no-underline hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                {tab.label}
              </Link>
            ))}
          </nav>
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

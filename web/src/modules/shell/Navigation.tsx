import { Link } from "@tanstack/react-router";
import type { ComponentType } from "react";
import {
  DrillsIcon,
  GuideIcon,
  HistoryIcon,
  RehearsalIcon,
  StartIcon,
  ThemesIcon,
  type IconProps,
} from "../../components/icons";

interface Tab {
  to: string;
  label: string;
  title: string;
  icon: ComponentType<IconProps>;
}

/**
 * The screens of the navigation, in the order of the candidate's path. The titles are the document titles of each
 * screen; the groups are what she is doing (spec 04 §10, item 8).
 */
export const TABS = [
  { to: "/comecar", label: "Primeiros passos", title: "Primeiros passos", icon: StartIcon },
  { to: "/", label: "Como funciona", title: "Como funciona", icon: GuideIcon },
  { to: "/temas", label: "Temas", title: "Temas por disciplina", icon: ThemesIcon },
  { to: "/simulado", label: "Simulado", title: "Simulado", icon: RehearsalIcon },
  { to: "/treinos", label: "Treinos", title: "Treinos de fala", icon: DrillsIcon },
  { to: "/historico", label: "Histórico", title: "Seus ensaios", icon: HistoryIcon },
] as const satisfies readonly Tab[];

const GROUPS: { label: string; paths: readonly string[] }[] = [
  { label: "Preparar", paths: ["/comecar", "/", "/temas"] },
  { label: "Praticar", paths: ["/simulado", "/treinos"] },
  { label: "Você", paths: ["/historico"] },
];

/** The navigation's groups and links; the current screen is marked in the candidate's marker blue. */
export function NavGroups({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav aria-label="Seções" className="nav-groups">
      {GROUPS.map((group) => (
        <div key={group.label} className="nav-group">
          <p className="nav-group-label">{group.label}</p>
          <ul>
            {TABS.filter((tab) => group.paths.includes(tab.to)).map((tab) => (
              <li key={tab.to}>
                <Link
                  to={tab.to}
                  activeOptions={{ exact: true }}
                  activeProps={{ "aria-current": "page" }}
                  className="nav-link"
                  onClick={onNavigate}
                >
                  <tab.icon />
                  {tab.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

/** The product's wordmark: the name in the display face, the exam it trains for in marker. */
export function Wordmark() {
  return (
    <Link to="/" className="wordmark" aria-label="Ensaio da Prova Prática, início">
      <span className="wordmark-name">Ensaio</span>
      <span className="wordmark-exam">prova prática SEDUC-CE</span>
    </Link>
  );
}

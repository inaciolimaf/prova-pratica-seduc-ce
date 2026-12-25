import { BoardSection } from "../../components/board";

const SOURCES = [
  [
    "https://www.cev.uece.br/wp-content/uploads/2026/08/do20260814p01.pdf",
    "Edital nº 014/2026-SEDUC/SEPLAG (DOE 14/08/2026)",
  ],
  ["https://www.cev.uece.br/wp-content/uploads/2026/08/cronogramaseduc2026.pdf", "Cronograma 2026, parte 1"],
  [
    "https://www.cev.uece.br/wp-content/uploads/2022/02/do20181109p02.pdf",
    "Edital nº 033/2018: regras e critérios da Prova Prática",
  ],
  [
    "https://www.cev.uece.br/wp-content/uploads/2022/02/comunicado144.2018.pdf",
    "Comunicado nº 144/2018: temas e instruções do plano",
  ],
  [
    "https://www.cev.uece.br/wp-content/uploads/2022/02/comunicado161.2018.pdf",
    "Comunicado nº 161/2018: resultado e motivos de eliminação",
  ],
  [
    "https://www.cev.uece.br/wp-content/uploads/2023/07/Plano-de-Aula-Prova-Didatica-Aula-SME-2023.pdf",
    "Modelo de plano de aula da CEV (Sobral 2023)",
  ],
] as const;

/** The official documents the figures and rules come from: a plain list at the foot of the board, no box. */
export function SourcesSection() {
  return (
    <BoardSection title="Fontes" titleId="fontes">
      <ul className="guide-list guide-sources">
        {SOURCES.map(([href, text]) => (
          <li key={href}>
            <a href={href} target="_blank" rel="noopener noreferrer">
              {text}
            </a>
          </li>
        ))}
      </ul>
    </BoardSection>
  );
}

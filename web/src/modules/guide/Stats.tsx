import { useQuery } from "@tanstack/react-query";
import { fetchStats2018, stats2018Key } from "../../api/catalog";
import { BoardSection } from "../../components/board";
import { QueryView } from "../../components/States";
import { Note, Table } from "../../components/ui";
import { formatNumber } from "../../lib/formatting";
import { Facts } from "./Facts";

/** The bar of the median on a scale from 15 to 25 points: where a lesson sits in the list. */
const barWidth = (median: number): string =>
  `${Math.max(0, Math.min(100, ((median - 15) / 10) * 100)).toFixed(0)}%`;

/** The 2018 results per subject, from the API (`/api/stats-2018`). */
export function StatsSection() {
  const query = useQuery({ queryKey: stats2018Key, queryFn: fetchStats2018 });
  return (
    <BoardSection title="O que os números de 2018 mostram" titleId="numeros-2018">
      <p>
        Analisamos o resultado preliminar dos <strong>3.966 candidatos</strong> que deram aula em 2018
        (Comunicado nº 161/2018, da CEV/UECE).
      </p>
      <Facts
        items={[
          { value: "5,2%", label: "eliminados por nota abaixo de 12,5" },
          { value: "21,3 / 25", label: "nota do meio da lista (mediana, 85%)" },
          { value: "6,2 / 7,5", label: "média na parte pedagógica" },
          { value: "14,0 / 17,5", label: "média na parte específica da disciplina" },
        ]}
      />
      <Note>
        <strong>Leitura:</strong> quase todo mundo passa, mas quase todo mundo tira nota alta. A aula não
        serve só para não ser eliminada: ela decide a posição na lista. Perder 3 pontos para a mediana derruba
        muitas posições.
      </Note>
      <QueryView query={query}>
        {(rows) => (
          <>
            <Table label="Resultado de 2018 por disciplina">
              <thead>
                <tr>
                  <th className="guide-stats-head guide-stats-name">Disciplina</th>
                  <th className="guide-stats-head text-right">Candidatos</th>
                  <th className="guide-stats-head text-right">Eliminados</th>
                  <th className="guide-stats-head text-right">Mediana</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.subject}>
                    <td className="guide-stats-cell guide-stats-name">{row.subject}</td>
                    <td className="guide-stats-cell guide-stats-figure">{formatNumber(row.candidates)}</td>
                    <td className="guide-stats-cell guide-stats-figure">
                      {`${formatNumber(row.eliminatedPct, 1)}%`}
                    </td>
                    <td className="guide-stats-cell guide-stats-figure">
                      <span className="block whitespace-nowrap">{`${formatNumber(row.median, 1)} / 25`}</span>
                      <span aria-hidden className="guide-stats-bar">
                        <span className="guide-stats-bar-fill" style={{ width: barWidth(row.median) }} />
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
            <p className="text-small text-muted">A barra mostra a mediana numa escala de 15 a 25 pontos.</p>
          </>
        )}
      </QueryView>
    </BoardSection>
  );
}

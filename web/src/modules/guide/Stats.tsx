import { useQuery } from "@tanstack/react-query";
import { fetchStats2018, stats2018Key } from "../../api/catalog";
import { QueryView } from "../../components/States";
import { Note, NUM, TD, TH, Table } from "../../components/ui";
import { formatNumber } from "../../lib/formatting";
import { Facts } from "./Intro";

/** The bar of the median on a scale from 15 to 25 points: where a lesson sits in the list. */
const barWidth = (median: number): string =>
  `${Math.max(0, Math.min(100, ((median - 15) / 10) * 100)).toFixed(0)}%`;

/** The 2018 results per subject, from the API (`/api/stats-2018`). */
export function StatsSection() {
  const query = useQuery({ queryKey: stats2018Key, queryFn: fetchStats2018 });
  return (
    <section className="flex flex-col gap-3">
      <h2 className="mt-9 text-[1.4rem] font-extrabold">O que os números de 2018 mostram</h2>
      <p>
        Analisamos o resultado preliminar dos <strong>3.966 candidatos</strong> que deram aula em 2018
        (Comunicado nº 161/2018).
      </p>
      <Facts
        items={[
          { value: "5,2%", label: "eliminados por nota abaixo de 12,5" },
          { value: "21,3 / 25", label: "nota mediana (85%)" },
          { value: "6,2 / 7,5", label: "média pedagógica" },
          { value: "14,0 / 17,5", label: "média específica" },
        ]}
      />
      <Note>
        <strong>Leitura:</strong> quase todo mundo passa, mas quase todo mundo tira nota alta. A aula não
        serve só para não ser eliminada: ela decide a posição na lista. Perder 3 pontos para a mediana derruba
        muitas posições.
      </Note>
      <QueryView query={query}>
        {(rows) => (
          <Table label="Resultado de 2018 por disciplina">
            <thead>
              <tr>
                <th className={TH}>Disciplina</th>
                <th className={`${TH} text-right`}>Candidatos</th>
                <th className={`${TH} text-right`}>Eliminados</th>
                <th className={`${TH} text-right`}>Mediana /25</th>
                <th className={TH} style={{ width: "30%" }}>
                  Mediana
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.subject}>
                  <td className={TD}>{row.subject}</td>
                  <td className={NUM}>{formatNumber(row.candidates)}</td>
                  <td className={NUM}>{`${formatNumber(row.eliminatedPct, 1)}%`}</td>
                  <td className={NUM}>{formatNumber(row.median, 1)}</td>
                  <td className={TD}>
                    <div className="w-full min-w-[60px] rounded bg-line">
                      <div className="h-2 rounded bg-marker" style={{ width: barWidth(row.median) }} />
                    </div>
                  </td>
                </tr>
              ))}
              <tr>
                <td colSpan={5} className="px-3 py-2 text-[0.86rem] text-muted">
                  Barras: mediana numa escala de 15 a 25 pontos.
                </td>
              </tr>
            </tbody>
          </Table>
        )}
      </QueryView>
    </section>
  );
}

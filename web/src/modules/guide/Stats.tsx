import { useQuery } from "@tanstack/react-query";
import { fetchStats2018, stats2018Key } from "../../api/catalog";
import { QueryView } from "../../components/States";
import { Note, Table } from "../../components/ui";
import { formatNumber } from "../../lib/formatting";
import { Facts } from "./Intro";

/** Tighter cells than the shared table: six columns of figures must fit 390 px. The subject column stays in view. */
const CELL = "border-b border-line px-1.5 py-2 align-top text-left text-[0.9rem]";
const HEAD = `${CELL} font-semibold text-muted`;
const FIGURE = `${CELL} text-right font-mono whitespace-nowrap tabular-nums`;
const NAME = `${CELL} sticky left-0 z-[1] bg-board break-words`;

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
                  <th className={`${HEAD} sticky left-0 z-[1] bg-board`}>Disciplina</th>
                  <th className={`${HEAD} text-right`}>Candidatos</th>
                  <th className={`${HEAD} text-right`}>Eliminados</th>
                  <th className={`${HEAD} text-right`}>Mediana</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.subject}>
                    <td className={NAME}>{row.subject}</td>
                    <td className={FIGURE}>{formatNumber(row.candidates)}</td>
                    <td className={FIGURE}>{`${formatNumber(row.eliminatedPct, 1)}%`}</td>
                    <td className={`${CELL} text-right`}>
                      <span className="block font-mono whitespace-nowrap tabular-nums">
                        {`${formatNumber(row.median, 1)} / 25`}
                      </span>
                      <span aria-hidden className="mt-1.5 ml-auto block h-1.5 w-16 rounded bg-line">
                        <span
                          className="block h-full rounded bg-marker"
                          style={{ width: barWidth(row.median) }}
                        />
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
            <p className="text-[0.9rem] text-muted">
              A barra mostra a mediana numa escala de 15 a 25 pontos.
            </p>
          </>
        )}
      </QueryView>
    </section>
  );
}

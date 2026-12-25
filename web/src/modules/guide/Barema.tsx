import { Sheet } from "../../components/board";
import { NUM, TD, TH, Table } from "../../components/ui";

const PEDAGOGICAL = [
  [
    "a",
    "Plano de aula com os requisitos, claro e coerente com os objetivos; linguagem correta",
    "1,5",
    "2,4",
  ],
  [
    "b",
    "Conteúdo claro e interessante, mostra a importância do tema, motiva a participação dos “alunos/banca”",
    "1,5",
    "2,4",
  ],
  ["c", "Metodologia e recursos que geram interesse; atividades bem distribuídas no tempo", "1,5", "2,4"],
  ["d", "Postura, gestos, linguagem correta e clara, voz audível", "1,5", "2,4"],
  ["e", "Avaliação da aprendizagem compatível com a aula, retomando os pontos principais", "1,5", "2,4"],
] as const;

const SPECIFIC = [
  ["a", "Plano coerente com o conteúdo proposto", "3,5", "5,6"],
  ["b", "Segurança, domínio e atualização; destaca os elementos principais do tema", "3,5", "5,6"],
  ["c", "Fundamentos teóricos, conceitos atualizados, termos técnicos corretos", "3,5", "5,6"],
  ["d", "Aprofundamento adequado e sequência lógica", "3,5", "5,6"],
  ["e", "Exemplos de aplicação e **indicação de referências bibliográficas**", "3,5", "5,6"],
] as const;

/** `**x**` in the copy is the bold of the legacy table: the one place a row needs inline emphasis. */
function Rich({ text }: { text: string }) {
  const parts = text.split("**");
  return (
    <>
      {parts.map((part, index) =>
        index % 2 === 1 ? <strong key={`${index}-${part}`}>{part}</strong> : part,
      )}
    </>
  );
}

function Group({ title, rows }: { title: string; rows: readonly (readonly string[])[] }) {
  return (
    <>
      <tr>
        <td colSpan={4} className="guide-barema-group">
          {title}
        </td>
      </tr>
      {rows.map(([letter, text, n2018, n2026]) => (
        <tr key={`${title}-${letter}`}>
          <td className={TD}>{letter}</td>
          <td className={TD}>
            <Rich text={text} />
          </td>
          <td className={NUM}>{n2018}</td>
          <td className={NUM}>{n2026}</td>
        </tr>
      ))}
    </>
  );
}

/**
 * The grading criteria of 2018 next to the estimate for 2026: the examiners' rubric, on a sheet. The table is fixed
 * to the sheet's width (the copy wraps, the figures keep their columns); the wrapper still scrolls, never clips.
 */
export function BaremaSection() {
  return (
    <Sheet title="Como a mesma banca avaliou em 2018" titleId="barema-2018" magnet="red">
      <p>
        Banca de três: <strong>um pedagogo</strong> (Avaliação Pedagógica, 30%) e{" "}
        <strong>dois professores da disciplina</strong> (Avaliação Específica, 70%). Nota = pedagógica + média
        das duas específicas. Em 2018 valia 25 pontos; em 2026 vale 40, e a proporção deve se manter.
      </p>
      <div className="guide-barema">
        <Table label="Aspectos avaliados em 2018 e estimativa para 2026">
          <colgroup>
            <col className="guide-barema-letter" />
            <col />
            <col className="guide-barema-figure" />
            <col className="guide-barema-figure" />
          </colgroup>
          <thead>
            <tr>
              <th className={TH}>Aspecto</th>
              <th className={TH}>O que o examinador marca</th>
              <th className={`${TH} text-right`}>2018</th>
              <th className={`${TH} text-right`}>2026*</th>
            </tr>
          </thead>
          <tbody>
            <Group title="Pedagógica, pedagogo" rows={PEDAGOGICAL} />
            <Group title="Específica, dois professores da área" rows={SPECIFIC} />
          </tbody>
        </Table>
      </div>
      <p className="sheet-note">
        * Estimativa de 2026: mesmos critérios de 2018 escalados de 25 para 40 pontos. Os pesos por aspecto de
        2018 são a divisão igual dos 7,5 e 17,5 pontos entre os 5 aspectos de cada planilha.
      </p>
    </Sheet>
  );
}

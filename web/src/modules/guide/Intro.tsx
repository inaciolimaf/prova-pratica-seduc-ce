/** The key numbers of a section, as a list with a hairline between rows: the figure, then what it means. */
export function Facts({ items }: { items: { value: string; label: string }[] }) {
  return (
    <dl className="flex flex-col border-y border-line">
      {items.map((item) => (
        <div
          key={item.value}
          className="grid grid-cols-[minmax(0,9.5rem)_minmax(0,1fr)] gap-x-4 border-b border-line py-2.5 last:border-b-0"
        >
          <dt className="font-mono text-[1.05rem] font-bold text-marker">{item.value}</dt>
          <dd className="text-[0.95rem] text-muted">{item.label}</dd>
        </div>
      ))}
    </dl>
  );
}

export function IntroSection() {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-3">
        <p className="text-[0.95rem] text-muted">2ª etapa do concurso, edital nº 014/2026-SEDUC/SEPLAG</p>
        <h1 className="text-[clamp(1.7rem,4.5vw,2.4rem)] font-extrabold tracking-tight">
          20 minutos de aula, um quadro branco e três examinadores
        </h1>
        <p className="max-w-[65ch] text-[1.08rem] text-muted">
          Tudo o que o edital de 2026 já garante, o que a mesma banca (CEV/UECE) fez em 2018 e como treinar
          para isso. No fim, use o Simulado para dar a aula falando e receber uma nota pelos mesmos critérios
          da banca.
        </p>
      </div>
      <Facts
        items={[
          { value: "20 + 5 min", label: "20 de aula e 5 de perguntas da banca" },
          { value: "48 h", label: "antes da aula, o tema é sorteado" },
          { value: "40 pts", label: "valor da prova; abaixo de 20 você é eliminado" },
          { value: "1/3", label: "da nota final vem desta prova prática" },
        ]}
      />
      <h2 className="mt-9 text-[1.4rem] font-extrabold">O que o edital de 2026 já diz</h2>
      <ul className="flex flex-col gap-1.5 pl-5">
        <li>
          Aula sobre um tema sorteado 48 horas antes do horário de cada candidato, tirado do programa de{" "}
          <strong>Conhecimentos Específicos</strong> da disciplina. Na disciplina de AEE (atendimento
          educacional especializado), a aula parte de um estudo de caso.
        </li>
        <li>Total de 25 minutos: 20 para a aula e 5 para as perguntas da banca.</li>
        <li>
          <strong>Só quadro branco.</strong> Proibido multimídia. A candidata leva{" "}
          <strong>pincel e apagador próprios</strong>.
        </li>
        <li>
          A aula é <strong>gravada</strong>, mas a gravação não é entregue ao candidato.
        </li>
        <li>
          Chamam para a aula até 1,7 vez o número de vagas por disciplina, pela soma das questões objetivas.
        </li>
        <li>
          Temas, critérios, modelo do plano e bancas saem num <strong>comunicado específico</strong> da
          CEV/UECE antes da convocação. Acompanhe em{" "}
          <a href="https://www.cev.uece.br/concursoseduc2026/" target="_blank" rel="noopener noreferrer">
            cev.uece.br/concursoseduc2026
          </a>
          . Resultado da objetiva previsto para 22/12/2026.
        </li>
      </ul>
    </section>
  );
}

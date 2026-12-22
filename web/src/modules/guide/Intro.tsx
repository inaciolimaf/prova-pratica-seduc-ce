import { Card } from "../../components/ui";

/** The big figures of the top of the guide: "20 + 5 min", "48 h", "40 pts", "1/3". */
export function Facts({ items }: { items: { value: string; label: string }[] }) {
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] gap-2.5">
      {items.map((item) => (
        <Card key={item.value} className="p-3.5">
          <b className="block font-mono text-[1.5rem] leading-tight text-marker">{item.value}</b>
          <span className="text-[0.88rem] text-muted">{item.label}</span>
        </Card>
      ))}
    </div>
  );
}

export function IntroSection() {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-3">
        <span className="text-[0.74rem] font-bold tracking-[0.09em] text-muted uppercase">
          2ª etapa · Edital nº 014/2026-SEDUC/SEPLAG
        </span>
        <h1 className="text-[clamp(1.7rem,4.5vw,2.4rem)] font-extrabold tracking-tight">
          20 minutos de aula, um quadro branco e três examinadores
        </h1>
        <p className="max-w-[65ch] text-[1.08rem] text-muted">
          Tudo o que o edital de 2026 já garante, o que a mesma banca (CEV/UECE) fez em 2018 e como treinar
          para isso. No fim, use o Simulado para dar a aula falando e receber uma nota no mesmo barema.
        </p>
      </div>
      <Facts
        items={[
          { value: "20 + 5 min", label: "20 de aula, 5 de perguntas da banca" },
          { value: "48 h", label: "antes da aula o tema é sorteado" },
          { value: "40 pts", label: "valor da prova; abaixo de 20 elimina" },
          { value: "1/3", label: "da nota (objetivas valem 80)" },
        ]}
      />
      <h2 className="mt-9 text-[1.4rem] font-extrabold">O que o edital de 2026 já diz</h2>
      <ul className="flex flex-col gap-1.5 pl-5">
        <li>
          Aula sobre tema sorteado 48 horas antes do horário de cada candidato, tirado do programa de{" "}
          <strong>Conhecimentos Específicos</strong> da disciplina. AEE apresenta um estudo de caso.
        </li>
        <li>Total de 25 minutos: 20 para a aula e 5 para questionamentos da banca.</li>
        <li>
          <strong>Só quadro branco.</strong> Proibido multimídia. A candidata leva{" "}
          <strong>pincel e apagador próprios</strong>.
        </li>
        <li>
          A aula é <strong>gravada</strong>, mas a gravação não é entregue ao candidato.
        </li>
        <li>Chamam para a aula até 1,7 vez o número de vagas por disciplina, pela soma das objetivas.</li>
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

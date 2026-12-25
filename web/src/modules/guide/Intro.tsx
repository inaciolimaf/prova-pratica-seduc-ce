import { Link } from "@tanstack/react-router";
import { BoardSection, Dominant, Written } from "../../components/board";
import { buttonClass } from "../../components/ui";

/** The exam's facts, written in the board's header row: printed values, the same facts the screen always stated. */
export function ExamFacts() {
  return (
    <>
      <Written ink="print" label="Tema sorteado">
        48 h antes
      </Written>
      <Written ink="print" label="Valor da prova">
        40 pts
      </Written>
      <Written ink="print" label="Eliminação">
        abaixo de 20
      </Written>
      <Written ink="print" label="Nota final">
        1/3 desta prova
      </Written>
    </>
  );
}

/** The dominant element of "Como funciona": the lesson's length, with the main action under it. */
export function IntroSection() {
  return (
    <>
      <Dominant figure="20 minutos" meaning="de aula para a banca, depois 5 minutos de arguição.">
        <p className="max-w-[65ch] text-body text-muted">
          2ª etapa do concurso, edital nº 014/2026-SEDUC/SEPLAG. Tudo o que o edital de 2026 já garante, o que
          a mesma banca (CEV/UECE) fez em 2018 e como treinar para isso. No fim, use o Simulado para dar a
          aula falando e receber uma nota pelos mesmos critérios da banca.
        </p>
        <Link to="/simulado" className={buttonClass("primary", "w-fit")}>
          Ir para o Simulado
        </Link>
      </Dominant>
      <BoardSection title="O que o edital de 2026 já diz" titleId="edital-2026">
        <ul className="guide-list">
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
      </BoardSection>
    </>
  );
}

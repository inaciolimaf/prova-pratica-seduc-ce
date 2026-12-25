import { BoardSection } from "../../components/board";
import { Note, NUM, TD, TH, Table } from "../../components/ui";
import { ExampleBoard } from "./Example";

const ROTEIRO = [
  ["0–2", "Entregar as três vias, cumprimentar, escrever no quadro o título e o objetivo."],
  [
    "2–5",
    "Introdução: pergunta problematizadora ligada ao cotidiano do aluno ou ao Ceará. Dizer por que o tema importa.",
  ],
  ["5–14", "Desenvolvimento: dois ou três conceitos centrais, um esquema no quadro e um exemplo concreto."],
  [
    "14–17",
    "Atividade rápida: uma ou duas perguntas para a “turma”, conferidas na hora. É o aspecto “avaliação compatível”.",
  ],
  ["17–20", "Síntese apontando o quadro, referência bibliográfica, ligação com a BNCC/DCRC e encerramento."],
] as const;

/** The rules of 2018 that the 2026 edital keeps, and the things that cost the candidate the lesson. */
export function RulesSection() {
  return (
    <>
      <BoardSection title="Motivos reais de eliminação em 2018" titleId="eliminacao-2018">
        <ul className="guide-list">
          <li>
            Não entregou as <strong>três vias do plano de aula</strong> à banca.
          </li>
          <li>
            O assunto da aula <strong>não estava dentro do tema sorteado</strong>.
          </li>
          <li>Inglês e Espanhol: plano não redigido no idioma (e a aula também precisa ser no idioma).</li>
          <li>Nota abaixo do mínimo.</li>
        </ul>
      </BoardSection>

      <BoardSection title="Regras de 2018 que devem se repetir" titleId="regras-2018">
        <ul className="guide-list">
          <li>
            Pode <strong>recortar o tema</strong>: escolher uma parte que caiba em 20 minutos. Mas a aula
            precisa ser completa, com introdução, desenvolvimento e conclusão, de acordo com o plano.
          </li>
          <li>
            Os <strong>20 minutos começam quando ela entra na sala</strong>, incluindo arrumar o material.
          </li>
          <li>
            <strong>Proibido entrar com relógio</strong>, nem analógico, e celular fica guardado. Ela precisa
            sentir o tempo sem olhar.
          </li>
          <li>
            Plano no modelo da CEV, digitado em <strong>Verdana 9</strong>, impresso só de um lado, três vias
            num envelope aberto com o rótulo padrão.
          </li>
          <li>
            Não pode levar “alunos”. A banca faz o papel da turma, e o critério fala em participação dos
            “alunos/banca”.
          </li>
          <li>
            Em 2018 cartazes e banners eram permitidos. O edital de 2026 fala só em quadro branco: não conte
            com cartaz até o comunicado sair.
          </li>
        </ul>
      </BoardSection>
    </>
  );
}

export function RoteiroSection() {
  return (
    <>
      <BoardSection title="Roteiro dos 20 minutos" titleId="roteiro-20">
        <Table label="Roteiro dos 20 minutos">
          <thead>
            <tr>
              <th className={`${TH} text-right`}>Minuto</th>
              <th className={TH}>O que fazer</th>
            </tr>
          </thead>
          <tbody>
            {ROTEIRO.map(([minute, text]) => (
              <tr key={minute}>
                <td className={NUM}>{minute}</td>
                <td className={TD}>{text}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      </BoardSection>
      <ExampleBoard />
    </>
  );
}

const TIPS = [
  [
    "Plano e aula iguais.",
    " O primeiro aspecto das duas planilhas é o plano. Tudo que estiver no plano precisa aparecer na aula, e vice-versa.",
  ],
  [
    "Objetivos com verbo observável",
    ": identificar, explicar, comparar, resolver. Evite “conhecer” e “entender”.",
  ],
  [
    "Fale com a banca como turma",
    ": perguntas dirigidas (“Pensem comigo: …”), sem esperar que respondam de fato.",
  ],
  ["Não fique de costas", ": escreva pouco, em letra grande, e vire para falar."],
  ["Cite pelo menos uma referência", " em voz alta e no plano. Vale ponto na específica (e)."],
  ["Contextualize com o Ceará", " e com a BNCC/DCRC do Ensino Médio. A SEDUC cobra o DCRC no programa."],
  [
    "Feche a aula antes dos 20 minutos.",
    " Se o tempo acabar no meio, perde a conclusão e a avaliação de uma vez.",
  ],
  [
    "Arguição:",
    " ouça a pergunta inteira, responda curto e com base teórica. Se não souber, admita e ligue a resposta ao que domina.",
  ],
] as const;

export function TipsSection() {
  return (
    <BoardSection title="Dicas que mais pesam na nota" titleId="dicas">
      <ul className="guide-list">
        {TIPS.map(([strong, rest]) => (
          <li key={strong}>
            <strong>{strong}</strong>
            {rest}
          </li>
        ))}
      </ul>
    </BoardSection>
  );
}

export function PlanSection() {
  return (
    <BoardSection title="Plano das 48 horas" titleId="plano-48">
      <Table label="Plano das 48 horas">
        <thead>
          <tr>
            <th className={`${TH} w-28`}>Quando</th>
            <th className={TH}>O que fazer</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className={TD}>
              <strong>Dia 1</strong>
            </td>
            <td className={TD}>
              Recortar o tema → escrever o plano → desenhar o quadro no papel → primeiro ensaio gravado no
              simulado.
            </td>
          </tr>
          <tr>
            <td className={TD}>
              <strong>Dia 2</strong>
            </td>
            <td className={TD}>
              Três ensaios com o cronômetro escondido → ajustar o que a banca IA apontou → imprimir as três
              vias, montar o envelope → separar pincéis (duas cores e um reserva), apagador e documento.
            </td>
          </tr>
          <tr>
            <td className={TD}>
              <strong>Dia da prova</strong>
            </td>
            <td className={TD}>Chegar 60 minutos antes. Sem relógio no pulso.</td>
          </tr>
        </tbody>
      </Table>
      <Note tone="green">
        <strong>Agora:</strong> sem saber o tema, a melhor preparação é ter um roteiro curto para cada tema
        provável da disciplina. Na aba Temas estão os 10 temas de 2018 e os tópicos do programa de 2026.
      </Note>
    </BoardSection>
  );
}

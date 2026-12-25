import { Area, Areas, BoardSection, Handwritten } from "../../components/board";

/** The example board: one lesson drawn on three areas of the whiteboard, written in marker. */
export function ExampleBoard() {
  return (
    <BoardSection title="Quadro em três áreas" titleId="quadro-exemplo">
      <div role="group" aria-labelledby="quadro-exemplo">
        <Areas>
          <Area title="Tema e roteiro">
            <Handwritten className="guide-example-line">
              <b>Tema</b> Ciclo da água
            </Handwritten>
            <Handwritten className="guide-example-line">
              <b>Objetivo</b> Explicar as etapas e relacionar com a seca no CE
            </Handwritten>
            <Handwritten className="guide-example-line">
              <b>Roteiro</b> 1. O que é, 2. Etapas, 3. Exercício
            </Handwritten>
          </Area>
          <Area title="Esquema central">
            <Handwritten className="guide-example-line">
              evaporação → condensação → precipitação → infiltração
            </Handwritten>
            <Handwritten className="guide-example-line">(desenho com setas)</Handwritten>
            <Handwritten ink="panel" className="guide-example-line">
              conceito-chave em vermelho
            </Handwritten>
          </Area>
          <Area title="Exemplo e atividade">
            <Handwritten className="guide-example-line">
              <b>Exemplo</b> Açude do Castanhão
            </Handwritten>
            <Handwritten className="guide-example-line">
              <b>Atividade</b> 1) Qual etapa…? 2) Por que…?
            </Handwritten>
            <Handwritten className="guide-example-line">
              <b>Ref.</b> Autor, ano
            </Handwritten>
          </Area>
        </Areas>
      </div>
    </BoardSection>
  );
}

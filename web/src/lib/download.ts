/**
 * The lesson plan as a Word file in the CEV/UECE model (Verdana 9, the sections of the form). The file has no
 * school-year line: the edital names none for the lesson (glossary, "Plano de aula").
 */
import type { PlanFields } from "./store";

export interface PlanDocument {
  subject: string;
  themeLabel: string;
  theme: string;
  plan: PlanFields;
}

const escapeHtml = (text: string): string =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\n/g, "<br>");

const section = (title: string, value: string): string =>
  `<h3>${escapeHtml(title)}</h3><p>${escapeHtml(value)}</p>`;

/** The HTML that Word opens as a `.doc` (the legacy layout, with the identification block). */
export function buildPlanHtml(doc: PlanDocument): string {
  const identification = [
    `Disciplina: ${doc.subject}`,
    `Tema sorteado: ${doc.themeLabel}`,
    `Tema: ${doc.theme}`,
    "Data da aula: ____/____/______   Horário: ______   Nº de inscrição: __________",
    "Nome do candidato: ______________________________",
  ].join("\n");
  return (
    "<html><head><meta charset='utf-8'><style>body{font-family:Verdana;font-size:9pt}" +
    "h2{font-size:11pt;text-align:center}h3{font-size:9pt;margin:10pt 0 2pt}</style></head><body>" +
    "<h2>PROVA PRÁTICA (AULA) – PLANO DE AULA</h2><p>Concurso Público para Professor da SEDUC/CE</p>" +
    section("1. Identificação", identification) +
    section("2. Objetivos", doc.plan.objectives) +
    section("Conteúdo Programático", doc.plan.content) +
    section("Metodologia e Recursos Pedagógicos", doc.plan.methodology) +
    section("3. Avaliação", doc.plan.assessment) +
    section("4. Indicações Bibliográficas", doc.plan.references) +
    "<p><br>____________________________________<br>Assinatura do(a) candidato(a)</p></body></html>"
  );
}

/** Saves the plan as `plano-de-aula.doc` through a temporary link (the browser's own download). */
export function downloadPlan(doc: PlanDocument): void {
  const blob = new Blob([buildPlanHtml(doc)], { type: "application/msword" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "plano-de-aula.doc";
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

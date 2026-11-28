import type { Patient } from "../../models/pci";
import { CARDS, COMORBIDITIES, LAB_SECTIONS, TRIBOOL, bmi, elapsed, type Field, type FormState } from "./patientDataSchema";

const EMPTY = "—";

const escapeHtml = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

/** Turns the raw form text for one field into what a reader should see on paper. */
export function displayValue(field: Field, raw: string): string {
  const value = (raw ?? "").trim();
  switch (field.kind) {
    case "bool": return value === "true" ? "Yes" : "No";
    case "tribool":
    case "select": {
      const options = field.options ?? TRIBOOL;
      const label = options.find(([optionValue]) => optionValue === value)?.[1];
      return value === "" ? EMPTY : label ?? value;
    }
    case "datetime": return value ? value.replace("T", " ") : EMPTY;
    default: return value || EMPTY;
  }
}

const STYLES = `
  @page { size: A4; margin: 14mm 12mm 16mm; }
  * { box-sizing: border-box; }
  body { margin: 0; font: 10pt/1.4 "Segoe UI", Arial, sans-serif; color: #14213d; }
  header { border-bottom: 2px solid #14213d; padding-bottom: 6px; margin-bottom: 10px; }
  header h1 { margin: 0 0 2px; font-size: 16pt; }
  header p { margin: 0; font-size: 9pt; color: #5b6778; }
  section { margin: 0 0 10px; break-inside: avoid; }
  h2 { margin: 0 0 4px; padding: 3px 6px; font-size: 10.5pt; background: #e8edf3; }
  h3 { margin: 8px 0 3px; font-size: 9.5pt; }
  dl { display: grid; grid-template-columns: repeat(2, 1fr); gap: 0 14px; margin: 0; }
  dl div { display: flex; gap: 6px; padding: 2px 0; border-bottom: 1px solid #e3e7ee; break-inside: avoid; }
  dt { flex: 0 0 52%; color: #3d4a5c; }
  dd { flex: 1; margin: 0; font-weight: 600; word-break: break-word; }
  dl div.wide { grid-column: 1 / -1; }
  p.derived { margin: 6px 0 0; padding: 5px 8px; background: #f1f4f8; font-size: 9pt; }
  p.none { margin: 2px 0; color: #5b6778; }
  table { width: 100%; border-collapse: collapse; font-size: 9pt; }
  th, td { padding: 2px 6px; border: 1px solid #cfd6e0; text-align: left; }
  th { background: #f1f4f8; }
  footer { margin-top: 18px; font-size: 8.5pt; color: #5b6778; }
  .sign { margin-top: 26px; width: 60%; border-top: 1px solid #14213d; padding-top: 2px; }
`;

function fieldsHtml(fields: Field[], values: Record<string, string>): string {
  const items = fields.map((field) => {
    const wide = field.kind === "textarea" ? ' class="wide"' : "";
    return `<div${wide}><dt>${escapeHtml(field.label)}</dt><dd>${escapeHtml(displayValue(field, values[field.key] ?? ""))}</dd></div>`;
  });
  return `<dl>${items.join("")}</dl>`;
}

function comorbiditiesHtml(state: FormState): string {
  const present = [
    ...COMORBIDITIES.filter((c) => state.comorbid[c.name]?.on).map((c) => ({ name: c.name, details: c.specify ? state.comorbid[c.name].details.trim() : "" })),
    ...state.extraComorbid.map((c) => ({ name: c.name, details: c.details ?? "" })),
  ];
  if (!present.length) return '<p class="none">None recorded.</p>';
  return `<dl>${present.map((c) => `<div><dt>${escapeHtml(c.name)}</dt><dd>${escapeHtml(c.details || "Yes")}</dd></div>`).join("")}</dl>`;
}

function labsHtml(state: FormState): string {
  return LAB_SECTIONS.map((lab) => {
    const rows = state.labs[lab.key].filter((row) => Object.values(row).some((x) => x.trim() !== ""));
    if (!rows.length) return `<h3>${escapeHtml(lab.title)}</h3><p class="none">No results recorded.</p>`;
    const head = `<tr><th>Date and time</th>${lab.columns.map((c) => `<th>${escapeHtml(c.label)}</th>`).join("")}</tr>`;
    const body = rows.map((row) => `<tr><td>${escapeHtml(row.timestamp.replace("T", " ") || EMPTY)}</td>${lab.columns.map((c) => `<td>${escapeHtml(row[c.field]?.trim() || EMPTY)}</td>`).join("")}</tr>`).join("");
    return `<h3>${escapeHtml(lab.title)}</h3><table>${head}${body}</table>`;
  }).join("");
}

/** Builds a complete, self-contained HTML page of the form as currently filled in. */
export function buildPatientFormHtml(patient: Patient, state: FormState, generatedAt = new Date()): string {
  const v = state.values;
  const sections = CARDS.map((card, index) => {
    let body = card.fields.length ? fieldsHtml(card.fields, v) : "";
    if (card.extra === "derived") {
      body += `<p class="derived">BMI <strong>${escapeHtml(bmi(v["patient.height_cm"], v["patient.weight_kg"]))}</strong> · Chest pain to ER consult <strong>${escapeHtml(elapsed(v["episode.index_chest_pain_date"], v["episode.er_consult_date"]))}</strong> · Chest pain to PCI <strong>${escapeHtml(elapsed(v["episode.index_chest_pain_date"], v["episode.pci_date"]))}</strong></p>`;
    }
    if (card.extra === "comorbidities") body += comorbiditiesHtml(state);
    if (card.extra === "labs") body += labsHtml(state);
    return `<section><h2>${String(index + 1).padStart(2, "0")}. ${escapeHtml(card.title)}</h2>${body}</section>`;
  }).join("");

  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Patient data collection form</title><style>${STYLES}</style></head><body>
<header><h1>Patient Data Collection Form</h1><p>Patient ${escapeHtml(patient.patient_code)} · ${escapeHtml(patient.initials)} · Generated ${escapeHtml(generatedAt.toLocaleString("en-PH"))}</p></header>
${sections}
<footer><div class="sign">Interventional cardiologist signature</div></footer>
</body></html>`;
}

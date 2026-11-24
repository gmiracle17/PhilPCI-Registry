import type { PatientIntakePayload, PatientRecord, PatientRow } from "../../models/pci";

export type Kind = "text" | "textarea" | "int" | "dec" | "datetime" | "date" | "bool" | "tribool" | "select";
export type Options = readonly (readonly [string, string])[];

export interface Field { key: string; label: string; kind: Kind; options?: Options }
export interface Card {
  id: string;
  title: string;
  hint?: string;
  fields: Field[];
  extra?: "derived" | "comorbidities" | "labs";
}

export const TRIBOOL: Options = [["", "Not recorded"], ["true", "Yes"], ["false", "No"]];
const KILLIP: Options = [["", "Not recorded"], ["I", "Class I"], ["II", "Class II"], ["III", "Class III"], ["IV", "Class IV"]];
const FUNCTIONAL_CLASS: Options = [["", "Not recorded"], ["I", "Class I"], ["II", "Class II"], ["III", "Class III"], ["IV", "Class IV"]];
const SEX: Options = [["", "Not specified"], ["M", "Male"], ["F", "Female"], ["O", "Other"]];
const SMOKING: Options = [["", "Not recorded"], ["Current Smoker", "Current smoker"], ["Past Smoker", "Past smoker"], ["Never Smoked", "Never smoked"]];
const ALCOHOL: Options = [["", "Not recorded"], ["Current Drinker", "Current drinker"], ["Past Drinker", "Past drinker"], ["Never Drank", "Never drank"]];
const MI_TYPE: Options = [["", "Not applicable"], ["4A", "Type 4A"], ["4B", "Type 4B"], ["4C", "Type 4C"]];

const f = (key: string, label: string, kind: Kind = "text", options?: Options): Field => ({ key, label, kind, options });

const echoFields = (section: string): Field[] => [
  f(`${section}.date_of_echo`, "Date of echo", "date"),
  f(`${section}.ef_percent`, "EF (%)", "dec"),
  f(`${section}.lavi`, "LAVI", "dec"),
  f(`${section}.lvmi`, "LVMI", "dec"),
  f(`${section}.wall_motion_abnormalities`, "Wall motion abnormalities", "bool"),
  f(`${section}.significant_valvular_disease`, "Significant valvular disease", "bool"),
  f(`${section}.diastolic_dysfunction`, "Diastolic dysfunction", "bool"),
];

export const COMORBIDITIES: { name: string; specify: boolean }[] = [
  { name: "Diabetes mellitus", specify: false },
  { name: "Hypertension", specify: false },
  { name: "Gout", specify: false },
  { name: "Pre-existing cardiac disease", specify: true },
  { name: "Kidney disease", specify: true },
  { name: "Concomitant Non TB Infection", specify: true },
  { name: "Other comorbidities", specify: true },
];

/** Field keys are "<section>.<backend field>"; "patient" = top-level patient field. */
export const CARDS: Card[] = [
  { id: "patient", title: "Patient and timeline", extra: "derived", fields: [
    f("patient.initials", "Initials"),
    f("patient.age", "Age", "int"),
    f("patient.sex", "Sex", "select", SEX),
    f("patient.height_cm", "Height (cm)", "dec"),
    f("patient.weight_kg", "Weight (kg)", "dec"),
    f("episode.index_chest_pain_date", "Date of index chest pain", "datetime"),
    f("episode.er_consult_date", "Date of ER consult", "datetime"),
    f("episode.pci_date", "Date of PCI for IRA", "datetime"),
  ] },
  { id: "clinical", title: "Clinical status", fields: [
    f("episode.stemi_wall_involvement", "STEMI wall involvement"),
    f("episode.killip_class", "Killip class", "select", KILLIP),
    f("episode.grace_score", "GRACE score", "int"),
    f("episode.heart_failure_functional_class_pre_index_stemi", "Heart failure functional class before index STEMI", "select", FUNCTIONAL_CLASS),
    f("episode.active_chest_pain_at_pci", "Active chest pain at time of PCI", "tribool"),
  ] },
  { id: "comorbidities", title: "Comorbidities", extra: "comorbidities", fields: [] },
  { id: "lifestyle", title: "Smoking and alcohol", fields: [
    f("smoking.smoking", "Smoking status", "select", SMOKING),
    f("smoking.age_started_smoking", "Age started smoking", "int"),
    f("smoking.age_stopped", "Age stopped", "int"),
    f("smoking.total_packyears_lifetime", "Total pack-years (lifetime)", "int"),
    f("alcohol.alcohol_intake", "Alcohol intake status", "select", ALCOHOL),
    f("alcohol.history_of_binge", "History of binge", "int"),
  ] },
  { id: "macce", title: "History of MACCE before index STEMI", fields: [
    f("prior_macce.prior_mi", "Prior myocardial infarction", "bool"),
    f("prior_macce.prior_mi_date", "Date of prior MI", "date"),
    f("prior_macce.rhythm_disorder", "Rhythm disorder", "bool"),
    f("prior_macce.rhythm_disorder_type", "Rhythm disorder type"),
    f("prior_macce.rhythm_disorder_date", "Date of rhythm disorder", "date"),
    f("prior_macce.cerebrovascular_disease", "Cerebrovascular disease", "bool"),
    f("prior_macce.cerebrovascular_disease_date", "Date of cerebrovascular disease", "date"),
  ] },
  { id: "ecg", title: "12-lead ECG at time of STEMI", fields: [
    f("ecg.date_of_ecg", "Date and time of ECG", "datetime"),
    f("ecg.rhythm", "Rhythm"),
    f("ecg.qtc_ms", "QTc (ms)", "int"),
    f("ecg.qta_ms", "QTa (ms)", "int"),
    f("ecg.qrs_ms", "QRS (ms)", "int"),
    f("ecg.interpretation", "Interpretation", "textarea"),
  ] },
  { id: "labs", title: "Laboratory results", hint: "Add one row per date and time. Leave a test empty if it was not done.", extra: "labs", fields: [] },
  { id: "echo-initial", title: "2D echocardiography: initial", fields: echoFields("echo_initial") },
  { id: "echo-follow-up", title: "2D echocardiography: follow-up", hint: "Leave blank if there was no follow-up echo.", fields: echoFields("echo_follow_up") },
  { id: "procedure", title: "Interventional procedure", hint: "If the procedure date is left blank, the date of PCI above is used.", fields: [
    f("procedure.performed_at", "Procedure date and time", "datetime"),
    f("procedure.interventional_cardiologist", "Interventional cardiologist"),
    f("procedure.ira_revascularized", "IRA revascularized", "bool"),
    f("procedure.lmca_notes", "Left main coronary artery", "textarea"),
    f("procedure.lad_notes", "Left anterior descending artery", "textarea"),
    f("procedure.diagonal_disease_notes", "Diagonal disease", "textarea"),
    f("procedure.lcx_notes", "Left circumflex artery", "textarea"),
    f("procedure.om_disease_notes", "OM disease", "textarea"),
    f("procedure.rca_notes", "Right coronary artery", "textarea"),
    f("procedure.syntax_score_post_ptca_ira", "SYNTAX score after PTCA of IRA", "dec"),
    f("procedure.with_revascularization_non_culprit", "With revascularization of non-culprit vessels", "bool"),
    f("procedure.date_of_non_ira_revascularization", "Date of non-IRA revascularization", "date"),
    f("procedure.non_ira_revascularized", "Non-IRA vessels revascularized"),
  ] },
  { id: "complications", title: "PCI-related complications", fields: [
    f("complication.developed_complications", "Developed PCI-related complications", "bool"),
    f("complication.cin_requiring_dialysis", "Contrast-induced nephropathy, requiring dialysis", "bool"),
    f("complication.cin_not_requiring_dialysis", "Contrast-induced nephropathy, not requiring dialysis", "bool"),
    f("complication.femoral_pseudoaneurysm", "Femoral pseudoaneurysm", "bool"),
    f("complication.retroperitoneal_hematoma", "Retroperitoneal hematoma", "bool"),
    f("complication.radial_dissection", "Radial dissection", "bool"),
    f("complication.other_access_complications", "Other access-related complications"),
    f("complication.type_4a_4b_4c_mi", "Type 4A/4B/4C MI", "select", MI_TYPE),
    f("complication.pci_related_stroke", "PCI-related stroke", "bool"),
    f("complication.death_during_pci", "Death during PCI procedure", "bool"),
    f("complication.other_complications", "Other complications", "textarea"),
  ] },
  { id: "outcomes", title: "Outcomes", fields: [
    f("outcome.developed_new_onset_macce", "Developed new-onset MACCE after index STEMI", "bool"),
    f("outcome.macce_acs", "ACS", "bool"),
    f("outcome.macce_new_onset_af", "New-onset AF", "bool"),
    f("outcome.macce_cerebrovascular_disease", "Cerebrovascular disease", "bool"),
    f("outcome.macce_bleed", "Bleed", "bool"),
    f("outcome.macce_infarct", "Infarct", "bool"),
    f("outcome.macce_new_onset_heart_failure", "New-onset heart failure", "bool"),
    f("outcome.procedural_mortality", "Suffered procedural mortality", "bool"),
    f("outcome.date_of_death", "Date of death", "date"),
    f("outcome.icod", "Immediate cause of death (ICOD)"),
    f("outcome.acod", "Antecedent cause of death (ACOD)"),
    f("outcome.ucod", "Underlying cause of death (UCOD)"),
    f("outcome.ccod", "Contributory cause of death (CCOD)"),
  ] },
];

const ALL_FIELDS = CARDS.flatMap((card) => card.fields);
const SECTIONS = ["episode", "smoking", "alcohol", "prior_macce", "ecg", "echo_initial", "echo_follow_up", "procedure", "complication", "outcome"] as const;
const SECTION_TITLES: Record<string, string> = {
  smoking: "smoking history", alcohol: "alcohol history", procedure: "the procedure",
};
const REQUIRED: Record<string, { key: string; label: string }> = {
  smoking: { key: "smoking.smoking", label: "Smoking status" },
  alcohol: { key: "alcohol.alcohol_intake", label: "Alcohol intake status" },
  procedure: { key: "procedure.performed_at", label: "Procedure date and time" },
};

const sectionOf = (key: string) => key.split(".")[0];
const nameOf = (key: string) => key.split(".")[1];

// ---- laboratory results: a list of dated rows per test --------------------------------------

export type LabKey = "ntprobnp_results" | "troponin_results" | "creatinine_results" | "egfr_results" | "lipid_profile_results";
/** One row of form text: "timestamp" plus one entry per column (keys are the backend field names). */
export type LabRow = Record<string, string>;

export interface LabSection {
  key: LabKey; // also the name of the list in the API response and in the PATCH body
  title: string;
  addLabel: string;
  columns: { field: string; label: string }[];
  required: string[]; // columns that must be filled; if empty, at least one column must be
}

export const LAB_SECTIONS: LabSection[] = [
  { key: "ntprobnp_results", title: "NT-proBNP", addLabel: "NT-proBNP value", columns: [{ field: "value", label: "Value" }], required: ["value"] },
  { key: "troponin_results", title: "hs-Troponin I / Troponin I", addLabel: "troponin value", required: ["absolute_value"], columns: [
    { field: "absolute_value", label: "Absolute value" },
    { field: "elevation_above_cutoff_fold", label: "Above cut-off (×)" },
  ] },
  { key: "creatinine_results", title: "Creatinine", addLabel: "creatinine value", columns: [{ field: "value", label: "Value" }], required: ["value"] },
  { key: "egfr_results", title: "eGFR", addLabel: "eGFR value", columns: [{ field: "value", label: "Value" }], required: ["value"] },
  { key: "lipid_profile_results", title: "Lipid profile", addLabel: "lipid profile", required: [], columns: [
    { field: "total_cholesterol_mg_dl", label: "Total cholesterol (mg/dL)" },
    { field: "total_cholesterol_mmol_l", label: "Total cholesterol (mmol/L)" },
    { field: "triglycerides_mg_dl", label: "Triglycerides (mg/dL)" },
    { field: "triglycerides_mmol_l", label: "Triglycerides (mmol/L)" },
    { field: "ldl_mg_dl", label: "LDL (mg/dL)" },
    { field: "ldl_mmol_l", label: "LDL (mmol/L)" },
    { field: "vldl_mg_dl", label: "VLDL (mg/dL)" },
    { field: "vldl_mmol_l", label: "VLDL (mmol/L)" },
    { field: "hdl_mg_dl", label: "HDL (mg/dL)" },
    { field: "hdl_mmol_l", label: "HDL (mmol/L)" },
  ] },
];

export interface FormState {
  values: Record<string, string>;
  comorbid: Record<string, { on: boolean; details: string }>;
  extraComorbid: { name: string; details: string | null }[];
  labs: Record<LabKey, LabRow[]>;
  existed: string[]; // sections / lab lists that already had saved data
}

export const blankLabRow = (lab: LabSection): LabRow =>
  Object.fromEntries([["timestamp", ""], ...lab.columns.map((c) => [c.field, ""])]);

// ---- conversion helpers -------------------------------------------------------------------

const pad = (n: number) => String(n).padStart(2, "0");

function toLocalInput(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function toIso(local: string): string | null {
  const d = new Date(local);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function show(kind: Kind, value: unknown): string {
  if (value === null || value === undefined) return "";
  if (kind === "bool") return value ? "true" : "";
  if (kind === "tribool") return value === true ? "true" : value === false ? "false" : "";
  if (kind === "datetime") return toLocalInput(String(value));
  return String(value);
}

function convert(kind: Kind, raw: string): unknown {
  const value = raw.trim();
  switch (kind) {
    case "bool": return raw === "true";
    case "tribool": return raw === "" ? null : raw === "true";
    case "int": return value === "" ? null : Number(value);
    case "dec": return value === "" ? null : value;
    case "datetime": return value === "" ? null : toIso(value);
    case "date": return value === "" ? null : value;
    default: return raw;
  }
}

function isFilled(kind: Kind, raw: string): boolean {
  if (kind === "bool") return raw === "true";
  if (kind === "tribool") return raw !== "";
  return raw.trim() !== "";
}

const first = (rows?: PatientRow[]) => [...(rows ?? [])].sort((a, b) => (a.id ?? 0) - (b.id ?? 0))[0];

function sourceFor(record: PatientRecord, section: string): PatientRow | undefined {
  switch (section) {
    case "patient": return record as unknown as PatientRow;
    case "episode": return first(record.episodes);
    case "smoking": return record.smoking_history;
    case "alcohol": return record.alcohol_history;
    case "prior_macce": return first(record.prior_macce_records);
    case "ecg": return first(record.ecg_results);
    case "echo_initial": return first((record.echocardiograms ?? []).filter((e) => e.echo_type === "INITIAL"));
    case "echo_follow_up": return first((record.echocardiograms ?? []).filter((e) => e.echo_type === "FOLLOW_UP"));
    case "procedure": return first(record.procedures);
    case "complication": return first(record.complications);
    case "outcome": return first(record.outcomes);
    default: return undefined;
  }
}

// ---- record -> form -------------------------------------------------------------------------

export function toFormState(record: PatientRecord): FormState {
  const values: Record<string, string> = {};
  for (const field of ALL_FIELDS) values[field.key] = show(field.kind, sourceFor(record, sectionOf(field.key))?.[nameOf(field.key)]);

  const known = new Set(COMORBIDITIES.map((c) => c.name));
  const comorbid: FormState["comorbid"] = {};
  const extraComorbid: FormState["extraComorbid"] = [];
  for (const item of record.comorbidities ?? []) {
    if (known.has(item.comorbidity_name)) comorbid[item.comorbidity_name] = { on: true, details: item.details ?? "" };
    else extraComorbid.push({ name: item.comorbidity_name, details: item.details });
  }

  const labs = {} as FormState["labs"];
  const existed: string[] = SECTIONS.filter((section) => sourceFor(record, section));
  for (const lab of LAB_SECTIONS) {
    const saved = [...((record[lab.key] as unknown as PatientRow[] | undefined) ?? [])]
      .sort((a, b) => String(a.timestamp).localeCompare(String(b.timestamp)));
    if (saved.length) existed.push(lab.key);
    const rows = saved.map((row) => ({
      timestamp: toLocalInput(String(row.timestamp)),
      ...Object.fromEntries(lab.columns.map((c) => [c.field, show("dec", row[c.field])])),
    }));
    labs[lab.key] = rows.length ? rows : [blankLabRow(lab)];
  }

  return { values, comorbid, extraComorbid, labs, existed };
}

// ---- form -> request body ---------------------------------------------------------------------

export function buildPayload(state: FormState): { payload: PatientIntakePayload } | { error: string } {
  const { values } = state;
  const read = (field: Field) => convert(field.kind, values[field.key] ?? "");
  const filled = (field: Field) => isFilled(field.kind, values[field.key] ?? "");
  const payload: PatientIntakePayload = {};

  for (const field of ALL_FIELDS.filter((x) => sectionOf(x.key) === "patient")) payload[nameOf(field.key)] = read(field);
  const initials = String(payload.initials ?? "").trim().toUpperCase();
  if (!initials) return { error: "Initials are required." };
  payload.initials = initials;
  const age = payload.age as number | null;
  if (age !== null && (!Number.isInteger(age) || age < 0 || age > 120)) return { error: "Enter an age between 0 and 120." };
  const weight = payload.weight_kg === null ? null : Number(payload.weight_kg);
  if (weight !== null && !(weight > 0 && weight <= 500)) return { error: "Enter a weight greater than 0 and up to 500 kg." };
  const height = payload.height_cm === null ? null : Number(payload.height_cm);
  if (height !== null && !(height > 0 && height <= 300)) return { error: "Enter a height greater than 0 and up to 300 cm." };

  payload.comorbidities = [
    ...COMORBIDITIES.filter((c) => state.comorbid[c.name]?.on).map((c) => ({
      name: c.name,
      details: c.specify ? state.comorbid[c.name].details.trim() || null : null,
    })),
    ...state.extraComorbid,
  ];

  const existed = new Set(state.existed);
  for (const section of SECTIONS) {
    const own = ALL_FIELDS.filter((x) => sectionOf(x.key) === section);
    if (!existed.has(section) && !own.some(filled)) continue;

    const body: Record<string, unknown> = {};
    for (const field of own) body[nameOf(field.key)] = read(field);
    if (section === "procedure" && !body.performed_at) body.performed_at = convert("datetime", values["episode.pci_date"] ?? "");

    const need = REQUIRED[section];
    if (need && (body[nameOf(need.key)] === null || body[nameOf(need.key)] === "")) {
      return { error: `${need.label} is required to save ${SECTION_TITLES[section]}.` };
    }

    if (section === "episode") {
      const start = body.index_chest_pain_date as string | null;
      for (const [name, label] of [["er_consult_date", "ER consult"], ["pci_date", "PCI"]] as const) {
        const end = body[name] as string | null;
        if (start && end && end < start) return { error: `${label} cannot be before the index chest pain.` };
      }
    }
    payload[section] = body;
  }

  // Lab lists replace the saved rows, so an emptied list is sent too when rows existed before.
  for (const lab of LAB_SECTIONS) {
    const rows = state.labs[lab.key].filter((row) => Object.values(row).some((x) => x.trim() !== ""));
    for (const row of rows) {
      const incomplete = !row.timestamp || lab.required.some((c) => !row[c].trim()) || !lab.columns.some((c) => row[c.field].trim());
      if (incomplete) {
        return { error: `Each ${lab.title} entry needs a date/time and ${lab.required.length ? "a value" : "at least one value"}.` };
      }
    }
    if (!rows.length && !existed.has(lab.key)) continue;
    payload[lab.key] = rows.map((row) => ({
      timestamp: toIso(row.timestamp),
      ...Object.fromEntries(lab.columns.map((c) => [c.field, row[c.field].trim() || null])),
    }));
  }
  return { payload };
}

// ---- display helpers -----------------------------------------------------------------------------

export function bmi(heightCm: string, weightKg: string): string {
  const h = Number(heightCm) / 100;
  const w = Number(weightKg);
  return h > 0 && w > 0 ? (w / (h * h)).toFixed(1) : "—";
}

export function elapsed(from: string, to: string): string {
  if (!from || !to) return "—";
  const ms = new Date(to).getTime() - new Date(from).getTime();
  if (Number.isNaN(ms)) return "—";
  if (ms < 0) return "check dates";
  const hours = Math.floor(ms / 3_600_000);
  return `${Math.floor(hours / 24)} days ${hours % 24} hours`;
}

/** Turns "Error invoking remote method ...: Error: API 400: {json}" into readable text. */
export function describeError(cause: unknown): string {
  const text = cause instanceof Error ? cause.message : String(cause ?? "");
  const match = text.match(/API (\d+): ([\s\S]*)$/);
  if (!match) return text || "Unable to save. Please try again.";
  try {
    return flatten(JSON.parse(match[2])).join(" ");
  } catch {
    return `The server returned an error (${match[1]}). Check the backend terminal for details.`;
  }
}

function flatten(value: unknown, path = ""): string[] {
  if (Array.isArray(value)) {
    return value.every((item) => typeof item === "string")
      ? [`${path ? `${path}: ` : ""}${value.join(" ")}`]
      : value.flatMap((item) => flatten(item, path));
  }
  if (value && typeof value === "object") {
    return Object.entries(value).flatMap(([key, item]) => flatten(item, path ? `${path} › ${key}` : key));
  }
  return [`${path ? `${path}: ` : ""}${String(value)}`];
}
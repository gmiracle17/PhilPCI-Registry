import { useEffect, useId, useState, type FormEvent, type ReactNode } from "react";
import "../../styles/patient-data-form.css";
import type { Patient } from "../../models/pci";
import { patientRepository } from "../../repositories/patientRepository";
import { buildPatientFormHtml } from "./patientFormPdf";
import {
  CARDS, COMORBIDITIES, LAB_SECTIONS, TRIBOOL, bmi, blankLabRow, buildPayload, describeError, elapsed, toFormState,
  type Field, type FormState, type LabRow, type LabSection,
} from "./patientDataSchema";

interface Props {
  patient: Patient;
  onBack(): void;
  onSaved(patient: Patient): void;
  onDirtyChange?(dirty: boolean): void;
  onSavingChange?(saving: boolean): void;
}

function fieldError(field: Field, value: string): string | null {
  if (field.key === "patient.initials" && !value.trim()) return "Enter the patient’s initials.";
  if (!value.trim()) return null;
  if (field.kind === "int" || field.kind === "dec") {
    const number = Number(value);
    if (!Number.isFinite(number) || number < 0) return "Enter a non-negative number.";
    if (field.kind === "int" && !Number.isInteger(number)) return "Enter a whole number.";
    if (field.key === "patient.age" && number > 120) return "Enter an age between 0 and 120.";
    if ((field.key.endsWith("ef_percent")) && number > 100) return "Enter a percentage between 0 and 100.";
    if (field.key === "patient.height_cm" && number > 300) return "Enter a height up to 300 cm.";
    if (field.key === "patient.weight_kg" && number > 500) return "Enter a weight up to 500 kg.";
    if (["patient.height_cm", "patient.weight_kg"].includes(field.key) && number <= 0) return "Enter a value greater than zero.";
  }
  return null;
}

function FieldControl({ field, value, error, onChange, onBlur }: { field: Field; value: string; error?: string; onChange(value: string): void; onBlur(): void }) {
  const id = useId();
  if (field.kind === "bool") return <label className="df-check"><input type="checkbox" checked={value === "true"} onChange={(event) => onChange(event.target.checked ? "true" : "")}/><span>{field.label}</span></label>;
  const text = (event: { target: { value: string } }) => onChange(event.target.value);
  const common = { id, name: field.key, onBlur, "aria-invalid": !!error, "aria-describedby": error ? `${id}-error` : undefined };
  let control: ReactNode;
  if (field.kind === "textarea") control = <textarea {...common} rows={2} value={value} onChange={text}/>;
  else if (field.kind === "select" || field.kind === "tribool") {
    const options = field.options ?? TRIBOOL;
    control = <select {...common} value={value} onChange={text}>{options.map(([optionValue, label]) => <option key={optionValue} value={optionValue}>{label}</option>)}</select>;
  } else if (field.kind === "int" || field.kind === "dec") control = <input {...common} type="number" step={field.kind === "int" ? "1" : "any"} min="0" value={value} onChange={text}/>;
  else if (field.kind === "datetime") control = <input {...common} type="datetime-local" value={value} onChange={text}/>;
  else if (field.kind === "date") control = <input {...common} type="date" value={value} onChange={text}/>;
  else control = <input {...common} type="text" value={value} onChange={text} autoComplete="off"/>;
  return <div className={field.kind === "textarea" ? "df-wide" : undefined}><label htmlFor={id}><span>{field.label}{field.key === "patient.initials" && <span aria-hidden="true"> *</span>}</span>{control}</label>{error && <small id={`${id}-error`} className="field-error">{error}</small>}</div>;
}

export function PatientDataForm({ patient, onBack, onSaved, onDirtyChange, onSavingChange }: Props) {
  const [state, setState] = useState<FormState | null>(null);
  const [baseline, setBaseline] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const dirty = state != null && baseline != null && JSON.stringify(state) !== baseline;
  useEffect(() => { onDirtyChange?.(dirty); }, [dirty, onDirtyChange]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => { onSavingChange?.(saving); }, [saving, onSavingChange]);
  const [message, setMessage] = useState<{ kind: "error" | "ok"; text: string } | null>(null);
  const [exportingPdf, setExportingPdf] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setState(null); setBaseline(null); setFieldErrors({});
    setLoadError(null);
    setMessage(null);
    patientRepository.getRecord(patient.id)
      .then((record) => { if (!cancelled) { const next = toFormState(record); setState(next); setBaseline(JSON.stringify(next)); } })
      .catch((cause) => { if (!cancelled) setLoadError(describeError(cause)); });
    return () => { cancelled = true; };
  }, [patient.id]);

  const update = (change: (current: FormState) => FormState) => {
    setState((current) => (current ? change(current) : current));
    setMessage(null);
  };
  const setValue = (key: string, value: string) => update((s) => ({ ...s, values: { ...s.values, [key]: value } }));
  const setComorbid = (name: string, entry: { on: boolean; details: string }) => update((s) => ({ ...s, comorbid: { ...s.comorbid, [name]: entry } }));
  const setLab = (lab: LabSection, index: number, change: Partial<LabRow>) =>
    update((s) => ({ ...s, labs: { ...s.labs, [lab.key]: s.labs[lab.key].map((row, i) => (i === index ? { ...row, ...change } : row)) } }));
  const addLab = (lab: LabSection) =>
    update((s) => ({ ...s, labs: { ...s.labs, [lab.key]: [...s.labs[lab.key], blankLabRow(lab)] } }));
  const removeLab = (lab: LabSection, index: number) =>
    update((s) => {
      const rows = s.labs[lab.key].filter((_, i) => i !== index);
      return { ...s, labs: { ...s.labs, [lab.key]: rows.length ? rows : [blankLabRow(lab)] } };
    });

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!state) return;
    const errors = Object.fromEntries(CARDS.flatMap((card) => card.fields).flatMap((field) => {
      const error = fieldError(field, state.values[field.key] ?? ""); return error ? [[field.key, error]] : [];
    }));
    setFieldErrors(errors);
    if (Object.keys(errors).length) { setMessage({ kind: "error", text: "Check the highlighted fields before saving." }); document.getElementsByName(Object.keys(errors)[0])[0]?.focus(); return; }
    const built = buildPayload(state);
    if ("error" in built) { setMessage({ kind: "error", text: built.error }); return; }
    setSaving(true);
    setMessage(null);
    try {
      const record = await patientRepository.saveIntake(patient.id, built.payload);
      const next = toFormState(record);
      setState(next); setBaseline(JSON.stringify(next)); setFieldErrors({});
      onSaved(patientRepository.toPatient(record));
      setMessage({ kind: "ok", text: "Patient data saved." });
    } catch (cause) {
      setMessage({ kind: "error", text: describeError(cause) });
    } finally {
      setSaving(false);
    }
  };

  // Exports what is on screen right now (including unsaved edits), so the PDF matches the form.
  const exportPdf = async () => {
    if (!state) return;
    setExportingPdf(true);
    setMessage(null);
    try {
      const html = buildPatientFormHtml(patient, state);
      const path = await patientRepository.exportPdf({ html, label: patient.patient_code });
      if (path) setMessage({ kind: "ok", text: `PDF saved to ${path}` });
    } catch (cause) {
      setMessage({ kind: "error", text: describeError(cause) });
    } finally {
      setExportingPdf(false);
    }
  };

  if (loadError) {
    return <div className="data-form">
      <p className="alert" role="alert">{loadError}</p>
      <div className="df-actions"><button type="button" className="table-action" onClick={onBack}>← Back to patient records</button></div>
    </div>;
  }
  if (!state) return <div className="data-form"><p className="df-hint">Loading patient data…</p></div>;

  const v = state.values;
  return <form className="data-form" onSubmit={submit} noValidate>
    <div className="page-title">
      <h1>Patient data collection form</h1>
      <p>Patient {patient.patient_code} · {patient.initials}. Fill in what is available; sections left empty are skipped.</p>
    </div>

    <nav className="df-section-nav" aria-label="Form sections">{CARDS.map((card) => <a key={card.id} href={`#patient-section-${card.id}`}>{card.title}</a>)}</nav>
    <fieldset className="df-editable" disabled={saving}>
    {CARDS.map((card, index) => <section className="content-card df-card" id={`patient-section-${card.id}`} key={card.id}>
      <div className="df-section-heading"><span aria-hidden="true">{String(index + 1).padStart(2, "0")}</span><h2>{card.title}</h2></div>
      {card.hint && <p className="df-hint">{card.hint}</p>}
      {card.fields.length > 0 && <div className="df-grid">
        {card.fields.map((field) => <FieldControl key={field.key} field={field} value={v[field.key] ?? ""} error={fieldErrors[field.key]} onBlur={() => { const error = fieldError(field, v[field.key] ?? ""); setFieldErrors((current) => { const next = { ...current }; if (error) next[field.key] = error; else delete next[field.key]; return next; }); }} onChange={(value) => { setValue(field.key, value); if (fieldErrors[field.key]) setFieldErrors((current) => ({ ...current, [field.key]: fieldError(field, value) ?? "" })); }}/>)}
      </div>}

      {card.extra === "derived" && <p className="df-derived">
        BMI <strong>{bmi(v["patient.height_cm"], v["patient.weight_kg"])}</strong>
        {" · "}Chest pain to ER consult <strong>{elapsed(v["episode.index_chest_pain_date"], v["episode.er_consult_date"])}</strong>
        {" · "}Chest pain to PCI <strong>{elapsed(v["episode.index_chest_pain_date"], v["episode.pci_date"])}</strong>
      </p>}

      {card.extra === "comorbidities" && <div className="df-grid">
        {COMORBIDITIES.map(({ name, specify }) => {
          const entry = state.comorbid[name] ?? { on: false, details: "" };
          return <div className="df-comorbidity" key={name}>
            <label className="df-check"><input type="checkbox" checked={entry.on} onChange={(event) => setComorbid(name, { ...entry, on: event.target.checked })}/><span>{name}</span></label>
            {specify && entry.on && <input type="text" aria-label={`${name} details`} placeholder="Specify" value={entry.details} onChange={(event) => setComorbid(name, { ...entry, details: event.target.value })}/>}
          </div>;
        })}
      </div>}

      {card.extra === "labs" && LAB_SECTIONS.map((lab) => <div className="df-troponins df-lab" key={lab.key}>
        <h3>{lab.title}</h3>
        {state.labs[lab.key].map((row, index) => <div className="df-troponin-row df-lab-row" key={index}>
          <label><span>Date and time</span><input type="datetime-local" value={row.timestamp} onChange={(event) => setLab(lab, index, { timestamp: event.target.value })}/></label>
          {lab.columns.map((column) => <label key={column.field}>
            <span>{column.label}</span>
            <input type="number" step="any" min="0" value={row[column.field] ?? ""} onChange={(event) => setLab(lab, index, { [column.field]: event.target.value })}/>
          </label>)}
          <button type="button" className="df-link" onClick={() => removeLab(lab, index)}>Remove</button>
        </div>)}
        <button type="button" className="df-link" onClick={() => addLab(lab)}>+ Add {lab.addLabel}</button>
      </div>)}
    </section>)}

    </fieldset>
    <div className="df-actions">
      <button type="button" className="table-action" disabled={saving} onClick={onBack}>← Patient records</button>
      <span className={`df-message ${message?.kind ?? ""}`} role={message?.kind === "error" ? "alert" : "status"}>{message?.text ?? (saving ? "Saving patient data…" : dirty ? "Unsaved changes" : "No unsaved changes")}</span>
      <button type="button" className="table-action" disabled={saving || exportingPdf} onClick={() => void exportPdf()}>{exportingPdf ? "Exporting…" : "Export to PDF"}</button>
      <button type="submit" className="back-button" disabled={saving}>{saving ? "Saving…" : "Save patient data"}</button>
    </div>
  </form>;
}
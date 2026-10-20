import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import "../../styles/patient-data-form.css";
import type { Patient } from "../../models/pci";
import { patientRepository } from "../../repositories/patientRepository";
import {
  CARDS, COMORBIDITIES, TRIBOOL, bmi, blankTroponin, buildPayload, describeError, elapsed, toFormState,
  type Field, type FormState, type TroponinRow,
} from "./patientDataSchema";

interface Props {
  patient: Patient;
  onBack(): void;
  onSaved(patient: Patient): void;
}

function FieldControl({ field, value, onChange }: { field: Field; value: string; onChange(value: string): void }) {
  if (field.kind === "bool") {
    return <label className="df-check"><input type="checkbox" checked={value === "true"} onChange={(event) => onChange(event.target.checked ? "true" : "")}/><span>{field.label}</span></label>;
  }
  const text = (event: { target: { value: string } }) => onChange(event.target.value);
  let control: ReactNode;
  if (field.kind === "textarea") control = <textarea rows={2} value={value} onChange={text}/>;
  else if (field.kind === "select" || field.kind === "tribool") {
    const options = field.options ?? TRIBOOL;
    control = <select value={value} onChange={text}>{options.map(([optionValue, label]) => <option key={optionValue} value={optionValue}>{label}</option>)}</select>;
  }
  else if (field.kind === "int") control = <input type="number" step="1" min="0" value={value} onChange={text}/>;
  else if (field.kind === "dec") control = <input type="number" step="any" min="0" value={value} onChange={text}/>;
  else if (field.kind === "datetime") control = <input type="datetime-local" value={value} onChange={text}/>;
  else if (field.kind === "date") control = <input type="date" value={value} onChange={text}/>;
  else control = <input type="text" value={value} onChange={text} autoComplete="off"/>;
  return <label className={field.kind === "textarea" ? "df-wide" : undefined}><span>{field.label}</span>{control}</label>;
}

export function PatientDataForm({ patient, onBack, onSaved }: Props) {
  const [state, setState] = useState<FormState | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ kind: "error" | "ok"; text: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    setState(null);
    setLoadError(null);
    setMessage(null);
    patientRepository.getRecord(patient.id)
      .then((record) => { if (!cancelled) setState(toFormState(record)); })
      .catch((cause) => { if (!cancelled) setLoadError(describeError(cause)); });
    return () => { cancelled = true; };
  }, [patient.id]);

  const update = (change: (current: FormState) => FormState) => {
    setState((current) => (current ? change(current) : current));
    setMessage(null);
  };
  const setValue = (key: string, value: string) => update((s) => ({ ...s, values: { ...s.values, [key]: value } }));
  const setComorbid = (name: string, entry: { on: boolean; details: string }) => update((s) => ({ ...s, comorbid: { ...s.comorbid, [name]: entry } }));
  const setTroponin = (index: number, change: Partial<TroponinRow>) =>
    update((s) => ({ ...s, troponins: s.troponins.map((row, i) => (i === index ? { ...row, ...change } : row)) }));
  const addTroponin = () => update((s) => ({ ...s, troponins: [...s.troponins, blankTroponin()] }));
  const removeTroponin = (index: number) =>
    update((s) => ({ ...s, troponins: s.troponins.length > 1 ? s.troponins.filter((_, i) => i !== index) : [blankTroponin()] }));

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!state) return;
    const built = buildPayload(state);
    if ("error" in built) { setMessage({ kind: "error", text: built.error }); return; }
    setSaving(true);
    setMessage(null);
    try {
      const record = await patientRepository.saveIntake(patient.id, built.payload);
      setState(toFormState(record));
      onSaved(patientRepository.toPatient(record));
      setMessage({ kind: "ok", text: "Patient data saved." });
    } catch (cause) {
      setMessage({ kind: "error", text: describeError(cause) });
    } finally {
      setSaving(false);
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
  return <form className="data-form" onSubmit={submit}>
    <div className="page-title">
      <h1>Patient data collection form</h1>
      <p>Patient {patient.patient_code} · {patient.initials}. Fill in what is available; sections left empty are skipped.</p>
    </div>

    {CARDS.map((card) => <section className="content-card df-card" key={card.id}>
      <h2>{card.title}</h2>
      {card.hint && <p className="df-hint">{card.hint}</p>}
      {card.fields.length > 0 && <div className="df-grid">
        {card.fields.map((field) => <FieldControl key={field.key} field={field} value={v[field.key] ?? ""} onChange={(value) => setValue(field.key, value)}/>)}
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

      {card.extra === "troponins" && <div className="df-troponins">
        <h3>hs-Troponin I / Troponin I</h3>
        {state.troponins.map((row, index) => <div className="df-troponin-row" key={index}>
          <label><span>Date and time</span><input type="datetime-local" value={row.timestamp} onChange={(event) => setTroponin(index, { timestamp: event.target.value })}/></label>
          <label><span>Absolute value</span><input type="number" step="any" min="0" value={row.value} onChange={(event) => setTroponin(index, { value: event.target.value })}/></label>
          <label><span>Above cut-off (×)</span><input type="number" step="any" min="0" value={row.fold} onChange={(event) => setTroponin(index, { fold: event.target.value })}/></label>
          <button type="button" className="df-link" onClick={() => removeTroponin(index)}>Remove</button>
        </div>)}
        <button type="button" className="df-link" onClick={addTroponin}>+ Add troponin value</button>
      </div>}
    </section>)}

    <div className="df-actions">
      <button type="button" className="table-action" onClick={onBack}>← Patient records</button>
      <span className={`df-message ${message?.kind ?? ""}`} role={message?.kind === "error" ? "alert" : "status"}>{message?.text}</span>
      <button type="submit" className="back-button" disabled={saving}>{saving ? "Saving…" : "Save patient data"}</button>
    </div>
  </form>;
}
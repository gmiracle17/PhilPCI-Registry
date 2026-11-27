import { useEffect, useState, type FormEvent } from "react";
import { Brand } from "../common/Brand";
import coronaryImage from "../../../coronary-map.jpg";
import type { NewPatient, Patient } from "../../models/pci";

interface Props {
  patients: Patient[];
  saving: boolean;
  error: string | null;
  onCreate(data: NewPatient): Promise<void>;
  onOpenPatient(patient: Patient): void;
  onHome(): void;
  onDirtyChange?(dirty: boolean): void;
}

export function LandingPage({ patients, saving, error, onCreate, onOpenPatient, onHome, onDirtyChange }: Props) {
  const [initials, setInitials] = useState("");
  const [patientCode, setPatientCode] = useState("");
  const [age, setAge] = useState("");
  const [weight, setWeight] = useState("");
  const [sex, setSex] = useState<NewPatient["sex"]>("");
  useEffect(() => { onDirtyChange?.(!!(initials || patientCode || age || weight || sex)); }, [initials, patientCode, age, weight, sex, onDirtyChange]);
  const [validation, setValidation] = useState("");

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!initials.trim() || !patientCode.trim()) { setValidation("Initials and patient code are required."); return; }
    const ageValue = age === "" ? null : Number(age);
    if (ageValue !== null && (!Number.isInteger(ageValue) || ageValue < 0 || ageValue > 120)) { setValidation("Enter an age between 0 and 120."); return; }
    const weightValue = weight === "" ? null : Number(weight);
    if (weightValue !== null && (!Number.isFinite(weightValue) || weightValue <= 0 || weightValue > 500)) { setValidation("Enter a weight greater than 0 and up to 500 kg."); return; }
    setValidation("");
    void onCreate({ initials: initials.trim().toUpperCase(), patient_code: patientCode.trim(), age: ageValue, sex, weightKg: weightValue });
  };

  return <main className="landing-page">
    <header className="landing-header"><Brand/><div className="landing-header-actions"><span className="landing-header-context">Patient intake</span><button type="button" disabled={saving} onClick={onHome}>Home</button></div></header>
    <div className="landing-content">
      <section className="landing-overview" aria-labelledby="landing-title">
        <span className="landing-section-label">New case</span>
        <h1 id="landing-title">Add new patient</h1>
        <p className="landing-intro">Enter patient details before opening the coronary map.</p>
        <div className="landing-map-card"><div className="landing-map-title"><strong>Next: coronary map</strong><span>11 selectable segments</span></div><img src={coronaryImage} alt="Coronary artery map preview"/></div>
        {patients.length > 0 && <div className="landing-recent"><h2>Existing patient records</h2><div className="landing-patient-list">{patients.slice(-3).reverse().map((patient) => <button key={patient.id} onClick={() => onOpenPatient(patient)}><strong>{patient.patient_code}</strong><span>{patient.initials} · Open record →</span></button>)}</div></div>}
      </section>
      <section className="landing-access" aria-labelledby="patient-form-title">
        <div className="landing-access-card">
          <span className="landing-section-label">Patient information</span>
          <h2 id="patient-form-title">New patient record</h2>
          <p className="landing-description">Required fields are marked with an asterisk.</p>
          <form className="patient-form" onSubmit={submit}><fieldset className="patient-intake-fields" disabled={saving}>
            <label>Patient code *<input value={patientCode} maxLength={30} onChange={(event) => setPatientCode(event.target.value)} placeholder="Enter patient code" autoComplete="off"/></label>
            <label>Initials *<input value={initials} maxLength={10} onChange={(event) => setInitials(event.target.value)} placeholder="e.g. JDS" autoComplete="off"/></label>
            <div className="patient-form-row"><label>Age<input type="number" min="0" max="120" value={age} onChange={(event) => setAge(event.target.value)} placeholder="Optional"/></label><label>Weight (kg)<input type="number" min="0.1" max="500" step="0.1" value={weight} onChange={(event) => setWeight(event.target.value)} placeholder="Optional"/></label></div>
            <label>Sex<select value={sex} onChange={(event) => setSex(event.target.value as NewPatient["sex"])}><option value="">Not specified</option><option value="M">Male</option><option value="F">Female</option></select></label>
            {(validation || error) && <p className="patient-form-error" role="alert">{validation || error}</p>}
            <button className="landing-primary" type="submit" disabled={saving}>{saving ? "Saving patient…" : "Save patient and open map"} <span aria-hidden="true">→</span></button>
          </fieldset></form>
          <div className="landing-mode"><span className="landing-mode-dot" aria-hidden="true"/><span><strong>Local workspace</strong><small>Account sign-in is not connected yet</small></span></div>
        </div>
      </section>
    </div>
  </main>;
}

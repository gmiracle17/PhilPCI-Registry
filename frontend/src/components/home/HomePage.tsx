import type { Patient } from "../../models/pci";

interface Props {
  patients: Patient[];
  activePatient: Patient | null;
  error: string | null;
  onAddPatient(): void;
  onPatientRecords(): void;
  onOpenPatient(patient: Patient): void;
  onContinue(): void;
}

export function HomePage({ patients, activePatient, error, onAddPatient, onPatientRecords, onOpenPatient, onContinue }: Props) {
  return <>
    <div className="page-title"><h1>Home</h1><p>PhilPCI-Registry · Coronary procedure documentation</p></div>
    {error && <div className="alert" role="alert">{error}</div>}
    <div className="home-grid">
      <section className="content-card home-start">
        <span className="landing-section-label">Patient intake</span>
        <h2>Start a patient record</h2>
        <p>Enter patient information before documenting coronary findings.</p>
        <button className="home-primary" onClick={onAddPatient}>Add new patient <span aria-hidden="true">→</span></button>
        <button className="home-text-link" onClick={onPatientRecords}>View patient records</button>
      </section>
      <section className="content-card home-overview">
        <h2>Workspace overview</h2>
        <div className="home-metric"><span>Patient records</span><strong>{patients.length}</strong></div>
        <div className="home-metric"><span>Current patient</span><strong className="home-current">{activePatient?.patient_code ?? "None selected"}</strong></div>
        {activePatient && <button className="home-continue" onClick={onContinue}>Continue to coronary map →</button>}
      </section>
    </div>
    <section className="content-card home-recent">
      <div className="card-heading"><h2>Recent patient records</h2><button className="table-action" onClick={onPatientRecords}>View all</button></div>
      {patients.length === 0 ? <div className="home-empty">No patient records yet. Add a patient to begin.</div> :
        <div className="home-patient-list">{patients.slice(-5).reverse().map((patient) => <button key={patient.id} onClick={() => onOpenPatient(patient)}><strong>{patient.patient_code}</strong><span>{patient.initials}</span><span>View details →</span></button>)}</div>}
    </section>
  </>;
}

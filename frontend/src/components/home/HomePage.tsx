import { useEffect, useState } from "react";
import type { Patient } from "../../models/pci";
import type { CoronaryFinding } from "../../models/finding";
import type { FindingRepository } from "../../repositories/FindingRepository";
import { coronarySegments, getSegment } from "../../config/coronarySegments";
import { FindingCharts } from "../summary/FindingCharts";

interface Props {
  patients: Patient[];
  activePatient: Patient | null;
  error: string | null;
  repository: FindingRepository;
  onAddPatient(): void;
  onPatientRecords(): void;
  onOpenPatient(patient: Patient): void;
  onContinue(): void;
}

export function HomePage({ patients, activePatient, error, repository, onAddPatient, onPatientRecords, onOpenPatient, onContinue }: Props) {
  const [findings, setFindings] = useState<CoronaryFinding[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [reload, setReload] = useState(0);
  useEffect(() => {
    let cancelled = false;
    setLoading(true); setLoadError(false);
    const known = new Set(patients.map((patient) => patient.id));
    repository.getAll().then((items) => {
      if (!cancelled) setFindings(items.filter((finding) => finding.patientId != null && known.has(finding.patientId)));
    }).catch(() => { if (!cancelled) setLoadError(true); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [patients, repository, reload]);
  const hasData = !loading && !loadError && !error;
  const patientCount = new Set(findings.map((finding) => finding.patientId)).size;
  const interventions = findings.filter((finding) => finding.intervention.performed).length;
  const groups = [["LM", "Left main"], ["LAD", "LAD"], ["LCX", "LCX"], ["RCA", "RCA"]] as const;
  const bars = groups.map(([key, label]) => ({ key, label, value: findings.filter((finding) => getSegment(finding.segmentId)?.arteryGroup === key).length }));
  const max = Math.max(1, ...bars.map((bar) => bar.value));
  return <>
    <div className="page-title page-title-actions"><div><span className="eyebrow">Registry overview</span><h1>Dashboard</h1><p>A view of your patients and coronary documentation.</p></div><button className="home-primary" onClick={onAddPatient}>Add new patient <span aria-hidden="true">+</span></button></div>
    {error && <div className="alert" role="alert">{error}</div>}
    <div className="dashboard-scope"><span className="scope-dot" aria-hidden="true"/> All registered patients <span>·</span> {window.philPCI ? "Registry data" : "This browser’s records"}</div>
    <section className="metric-grid" aria-label="Registry totals" aria-busy={loading}>
      <article className="metric-card"><span>Patient records</span><strong>{error ? "—" : patients.length}</strong><p>In your registry</p></article>
      <article className="metric-card"><span>Patients with findings</span><strong>{hasData ? patientCount : "—"}</strong><p>{hasData && patients.length ? `${Math.round(patientCount / patients.length * 100)}% of registered patients` : "Coronary documentation started"}</p></article>
      <article className="metric-card"><span>Coronary findings</span><strong>{hasData ? findings.length : "—"}</strong><p>Across all patients</p></article>
      <article className="metric-card"><span>Interventions recorded</span><strong>{hasData ? interventions : "—"}</strong><p>Findings with an intervention</p></article>
    </section>
    {loading && <div role="status" className="content-card loading-state">Loading registry charts…</div>}
    {loadError && <div className="alert" role="alert">Unable to load dashboard findings. <button className="table-action" onClick={() => setReload((value) => value + 1)}>Try again</button></div>}
    <div className="dashboard-grid">
      <section className="content-card artery-chart" aria-labelledby="artery-title"><div className="card-heading"><div><h2 id="artery-title">Findings by artery</h2><p className="section-description">Number of findings across all patients</p></div><span className="chart-badge">Registry</span></div>
        {hasData ? <><div className="bar-chart" role="img" aria-label={`Findings by artery: ${bars.map((bar) => `${bar.label} ${bar.value}`).join(", ")}`}>
          {bars.map((bar) => <div className="bar-row" key={bar.key}><span>{bar.label}</span><div className="bar-track"><div className="bar-fill" style={{ width: `${bar.value / max * 100}%` }}/></div><strong>{bar.value}</strong></div>)}
        </div><p className="chart-footnote">{findings.length ? "Each recorded segment contributes one finding." : "Your charts will fill in as findings are recorded."}</p></> : <p className="chart-footnote">{loading ? "Loading chart…" : "Chart unavailable"}</p>}
      </section>
      <section className="content-card dashboard-next"><span className="eyebrow">Your workspace</span><h2>{activePatient ? "Pick up where you left off" : "Start with a patient"}</h2><p>{activePatient ? "Continue documenting or review the patient’s findings." : "Add a patient or find an existing record using the search in the header."}</p>
        {activePatient ? <><div className="continue-patient"><span className="patient-avatar" aria-hidden="true">{activePatient.initials.slice(0, 2)}</span><div><strong>{activePatient.patient_code}</strong><small>{activePatient.initials}</small></div></div><button className="home-primary" onClick={onContinue}>View findings <span aria-hidden="true">→</span></button></> : <button className="home-primary" onClick={onAddPatient}>Add a patient <span aria-hidden="true">→</span></button>}
        <button className="home-text-link" onClick={onPatientRecords}>Browse patient records →</button>
      </section>
    </div>
    {hasData && <FindingCharts findings={findings} totalSegments={patients.length * coronarySegments.length} title="Registry findings overview" compact showEmpty/>}
    <section className="content-card home-recent">
      <div className="card-heading"><div><h2>Recently added patients</h2><p className="section-description">Open a patient’s findings directly.</p></div><button className="table-action" onClick={onPatientRecords}>View all patients →</button></div>
      {patients.length === 0 ? <div className="home-empty">No patient records yet. Add a patient to begin.</div> :
        <div className="home-patient-list">{patients.slice(-5).reverse().map((patient) => <button key={patient.id} onClick={() => onOpenPatient(patient)}><strong>{patient.patient_code}</strong><span>{patient.initials}</span><span>View findings →</span></button>)}</div>}
    </section>
  </>;
}

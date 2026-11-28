import { useEffect, useState } from "react";
import type { Patient } from "../../models/pci";
import type { CoronaryFinding } from "../../models/finding";
import type { FindingRepository } from "../../repositories/FindingRepository";
import { coronarySegments, getSegment } from "../../config/coronarySegments";
import { CHART_COLORS } from "../../utils/chartColors";
import { filterFindingsByDate, type FindingPeriod } from "../../utils/dashboardDates";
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
  const [period, setPeriod] = useState<FindingPeriod>("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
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
  const invalidRange = period === "custom" && !!startDate && !!endDate && startDate > endDate;
  const hasData = !loading && !loadError && !error && !invalidRange;
  const visibleFindings = invalidRange ? [] : filterFindingsByDate(findings, period, startDate, endDate);
  const scope = period === "all" ? "All time" : period === "custom" ? `${startDate || "Beginning"} to ${endDate || "today"}` : `Last ${period} days`;
  const patientCount = new Set(visibleFindings.map((finding) => finding.patientId)).size;
  const interventions = visibleFindings.filter((finding) => finding.intervention.performed).length;
  const groups = [["LM", "Left main"], ["LAD", "LAD"], ["LCX", "LCX"], ["RCA", "RCA"]] as const;
  const bars = groups.map(([key, label]) => ({ key, label, value: visibleFindings.filter((finding) => getSegment(finding.segmentId)?.arteryGroup === key).length }));
  const max = Math.max(1, ...bars.map((bar) => bar.value));
  return <>
    <div className="page-title page-title-actions"><div><span className="eyebrow">Philippine PCI Registry</span><h1>Dashboard</h1><p>A view of your patients and coronary documentation.</p></div><button className="home-primary" onClick={onAddPatient}>Add new patient <span aria-hidden="true">+</span></button></div>
    {error && <div className="alert" role="alert">{error}</div>}
    <section className="dashboard-filter content-card" aria-label="Dashboard date filters"><div><strong>Documentation period</strong><p>Filters charts by the date each finding was first recorded.</p></div><div className="date-filter-controls"><label>Period<select value={period} onChange={(event) => setPeriod(event.target.value as FindingPeriod)}><option value="all">All time</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option><option value="custom">Custom dates</option></select></label>{period === "custom" && <><label>From<input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)}/></label><label>To<input type="date" value={endDate} min={startDate || undefined} onChange={(event) => setEndDate(event.target.value)}/></label></>}</div></section>
    {invalidRange && <p className="alert" role="alert">The end date must be on or after the start date.</p>}
    <div className="dashboard-scope"><span className="scope-dot" aria-hidden="true"/> {scope} <span>·</span> All registered patients <span>·</span> {window.philPCI ? "Registry data" : "This browser’s records"}</div>
    <section className="metric-grid" aria-label="Registry totals" aria-busy={loading}>
      <article className="metric-card"><span>Patient records</span><strong>{error ? "—" : patients.length}</strong><p>All registered patients · all time</p></article>
      <article className="metric-card"><span>Patients with findings</span><strong>{hasData ? patientCount : "—"}</strong><p>{hasData && patients.length ? `${Math.round(patientCount / patients.length * 100)}% of registered patients` : "Coronary documentation started"}</p></article>
      <article className="metric-card"><span>Coronary findings</span><strong>{hasData ? visibleFindings.length : "—"}</strong><p>{scope}</p></article>
      <article className="metric-card"><span>Interventions recorded</span><strong>{hasData ? interventions : "—"}</strong><p>{scope} · findings with intervention</p></article>
    </section>
    {loading && <div role="status" className="content-card loading-state">Loading registry charts…</div>}
    {loadError && <div className="alert" role="alert">Unable to load dashboard findings. <button className="table-action" onClick={() => setReload((value) => value + 1)}>Try again</button></div>}
    <div className="dashboard-grid">
      <section className="content-card artery-chart" aria-labelledby="artery-title"><div className="card-heading"><div><h2 id="artery-title">Findings by artery</h2><p className="section-description">Recorded findings · {scope}</p></div><span className="chart-badge">Registry</span></div>
        {hasData ? <><div className="bar-chart" role="img" aria-label={`Findings by artery: ${bars.map((bar) => `${bar.label} ${bar.value}`).join(", ")}`}>
          {bars.map((bar) => <div className="bar-row" key={bar.key}><span>{bar.label}</span><div className="bar-track"><div className="bar-fill" style={{ width: `${bar.value / max * 100}%`, background: CHART_COLORS.artery[bar.key] }}/></div><strong>{bar.value}</strong></div>)}
        </div><p className="chart-footnote">{visibleFindings.length ? "Bar length shows the number of findings; totals are shown at the right." : period === "all" ? "Your charts will fill in as findings are recorded." : "No findings were recorded in this period. Try a wider date range."}</p></> : <p className="chart-footnote">{loading ? "Loading chart…" : "Chart unavailable"}</p>}
      </section>
      <section className="content-card dashboard-next"><span className="eyebrow">Your workspace</span><h2>{activePatient ? "Pick up where you left off" : "Start with a patient"}</h2><p>{activePatient ? "Continue documenting or review the patient’s findings." : "Add a patient or find an existing record using the search in the header."}</p>
        {activePatient ? <><div className="continue-patient"><span className="patient-avatar" aria-hidden="true">{activePatient.initials.slice(0, 2)}</span><div><strong>{activePatient.patient_code}</strong><small>{activePatient.initials}</small></div></div><button className="home-primary" onClick={onContinue}>View findings <span aria-hidden="true">→</span></button></> : <button className="home-primary" onClick={onAddPatient}>Add a patient <span aria-hidden="true">→</span></button>}
        <button className="home-text-link" onClick={onPatientRecords}>Browse patient records →</button>
      </section>
    </div>
    {hasData && <FindingCharts findings={visibleFindings} scope={`Recorded findings across registered patients · ${scope}`} totalSegments={patients.length * coronarySegments.length} title="Registry findings overview" compact showEmpty/>}
    <section className="content-card home-recent">
      <div className="card-heading"><div><h2>Recently added patients</h2><p className="section-description">Open a patient’s findings directly.</p></div><button className="table-action" onClick={onPatientRecords}>View all patients →</button></div>
      {patients.length === 0 ? <div className="home-empty">No patient records yet. Add a patient to begin.</div> :
        <div className="home-patient-list">{[...patients].sort((a, b) => b.id - a.id).slice(0, 5).map((patient) => <button key={patient.id} onClick={() => onOpenPatient(patient)}><strong>{patient.patient_code}</strong><span>{patient.initials}</span><span>View findings →</span></button>)}</div>}
    </section>
  </>;
}

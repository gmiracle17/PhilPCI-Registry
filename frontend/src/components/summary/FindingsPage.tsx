import { PatientSearch } from "../patients/PatientSearch";
import { FindingCharts } from "./FindingCharts";
import { FindingsSummary } from "./FindingsSummary";
import { coronarySegments } from "../../config/coronarySegments";
import type { CoronaryFinding } from "../../models/finding";
import type { Patient } from "../../models/pci";

interface Props {
  patients: Patient[];
  patient: Patient | null;
  findings: CoronaryFinding[];
  loading: boolean;
  saving: boolean;
  loadFailed: boolean;
  onRetry(): void;
  query: string;
  artery: string;
  filteredFindings: CoronaryFinding[];
  onSelectPatient(patient: Patient): void;
  onQuery(value: string): void;
  onArtery(value: string): void;
  onEdit(id: number): void;
  onMap(): void;
  onAddPatient(): void;
}

export function FindingsPage({ patients, patient, findings, loading, loadFailed, onRetry, saving, query, artery, filteredFindings, onSelectPatient, onQuery, onArtery, onEdit, onMap, onAddPatient }: Props) {
  const documented = new Set(findings.map((finding) => finding.segmentId)).size;
  return <>
    <div className="page-title page-title-actions"><div><span className="eyebrow">Patient workspace</span><h1>Findings & summary</h1><p>Coronary findings, interventions, and the full picture in one place.</p></div>
      {patient && <button className="home-primary" onClick={onMap}>Open coronary map <span aria-hidden="true">↗</span></button>}
    </div>
    <section className="patient-context patient-selector content-card" aria-label="Summary patient">
      <div><h2>{patient ? "Switch patient" : "Choose a patient"}</h2><p>Search by patient code or initials.</p></div>
      <PatientSearch patients={patients} selected={patient} onSelect={onSelectPatient} label="Search patients in findings" disabled={saving}/>
    </section>
    {!patient ? <section className="content-card empty-state"><span className="empty-symbol" aria-hidden="true">▤</span><h2>Select a patient to see their findings</h2><p>Search by patient code or initials above. Their findings and charts will appear here.</p>{patients.length === 0 && <button className="back-button" onClick={onAddPatient}>Add a patient</button>}</section> : loadFailed ? <section className="content-card empty-state"><h2>Findings unavailable</h2><p>Try loading this patient’s findings again.</p><button className="back-button" onClick={onRetry}>Try again</button></section> : loading ? <div className="content-card loading-state" role="status">Loading findings for {patient.patient_code}…</div> : <>
      <section className="metric-grid summary-metrics" aria-label="Patient findings totals">
        <article className="metric-card"><span>Segments documented</span><strong>{documented}<small> / {coronarySegments.length}</small></strong><p>For this patient</p></article>
        <article className="metric-card"><span>Interventions recorded</span><strong>{findings.filter((finding) => finding.intervention.performed).length}</strong><p>Across recorded findings</p></article>
        <article className="metric-card"><span>Segments not documented</span><strong>{Math.max(0, coronarySegments.length - documented)}</strong><p>No finding recorded yet</p></article>
      </section>
      <section className="content-card findings-card" aria-labelledby="recorded-findings-title">
        <div className="card-heading"><div><h2 id="recorded-findings-title">Recorded findings <span>({findings.length})</span></h2><p className="section-description">Lesion details and interventions for {patient.patient_code}.</p></div>
          <div className="table-filters"><input type="search" aria-label="Search segment" placeholder="Search segment" value={query} onChange={(event) => onQuery(event.target.value)}/><select aria-label="Filter artery" value={artery} onChange={(event) => onArtery(event.target.value)}><option value="all">All arteries</option><option value="LM">Left main</option><option value="LAD">LAD</option><option value="LCX">LCX</option><option value="RCA">RCA</option></select></div>
        </div>
        {findings.length > 0 && <div className="findings-filter-status"><p role="status">Showing {filteredFindings.length} of {findings.length} findings</p>{(query || artery !== "all") && <button className="table-action" onClick={() => { onQuery(""); onArtery("all"); }}>Clear filters</button>}</div>}
        {findings.length === 0 ? <div className="empty-state"><h3>No findings recorded yet</h3><p>Open the coronary map to document the first segment for this patient.</p><button className="back-button" onClick={onMap}>Record a finding →</button></div> : filteredFindings.length === 0 ? <div className="empty-state"><h3>No matching findings</h3><p>Try another segment or clear your filters to see all findings for this patient.</p></div> : <FindingsSummary findings={filteredFindings} onEdit={onEdit}/>}
      </section>
      <FindingCharts findings={findings} totalSegments={coronarySegments.length}/>
    </>}
  </>;
}

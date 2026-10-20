import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { CoronaryMap } from "./components/coronary/CoronaryMap";
import type { ScreenPoint } from "./components/coronary/CoronarySegment";
import { FindingPopover } from "./components/forms/FindingPopover";
import { PatientDataForm } from "./components/forms/PatientDataForm";
import { describeError } from "./components/forms/patientDataSchema";
import { LandingPage } from "./components/home/LandingPage";
import { HomePage } from "./components/home/HomePage";
import { FindingCharts } from "./components/summary/FindingCharts";
import { FindingsSummary } from "./components/summary/FindingsSummary";
import { coronarySegments, getSegment } from "./config/coronarySegments";
import { useFindings } from "./hooks/useFindings";
import type { FindingDraft } from "./models/finding";
import type { NewPatient, Patient } from "./models/pci";
import { ElectronFindingRepository } from "./repositories/ElectronFindingRepository";
import { LocalFindingRepository } from "./repositories/LocalFindingRepository";
import { patientRepository } from "./repositories/patientRepository";

const repository = window.philPCI ? new ElectronFindingRepository() : new LocalFindingRepository();
interface Selection { id: number; anchor: ScreenPoint; fromSummary?: boolean }
type View = "home" | "intake" | "workspace" | "records" | "findings" | "summary" | "dataform";

function SidebarIcon({ name }: { name: View }) {
  if (name === "home") return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 11 9-8 9 8M5 10v11h14V10M9 21v-7h6v7"/></svg>;
  if (name === "workspace") return <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>;
  if (name === "findings") return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h8l4 4v14H5V3z"/><path d="M15 3v5h4M8 12h8M8 16h8"/></svg>;
  if (name === "records") return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v15H4zM8 5V3h8v2M8 10h8M8 14h5"/></svg>;
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5H5v16h14V5h-3M9 3h6l1 4H8zM8 12h8M8 16h6"/></svg>;
}

function ProcedureStatus({ count }: { count: number }) {
  return <div className="procedure-status" aria-label="Current procedure status">
    <div className="status-stat"><span className="status-icon" aria-hidden="true">▤</span><span><small>Findings recorded</small><strong>{count} <em>of {coronarySegments.length} segments</em></strong></span></div>
    <div className="status-stat"><span className="status-icon amber" aria-hidden="true">◷</span><span><small>Procedure status</small><strong className="status-progress">In progress</strong></span></div>
  </div>;
}

function interventionDetails(item: FindingDraft["intervention"]) {
  if (!item.performed) return "No intervention recorded";
  const details = [item.deviceType?.replaceAll("-", " ") ?? "Device"];
  if (item.deviceDiameterMm && item.deviceLengthMm) details.push(`${item.deviceDiameterMm} × ${item.deviceLengthMm} mm`);
  if (item.ivus) details.push("IVUS");
  if (item.oct) details.push("OCT");
  if (item.rotationalAtherectomy) details.push("Rotational atherectomy");
  if (item.orbitalAtherectomy) details.push("Orbital atherectomy");
  if (item.intravascularLithotripsy) details.push("Intravascular lithotripsy");
  return details.join(", ");
}

export function App() {
  const [selection, setSelection] = useState<Selection | null>(null);
  const [view, setView] = useState<View>("home");
  const [patients, setPatients] = useState<Patient[]>([]);
  const [activePatient, setActivePatient] = useState<Patient | null>(null);
  const [recordPatient, setRecordPatient] = useState<Patient | null>(null);
  const [patientError, setPatientError] = useState<string | null>(null);
  const [patientSaving, setPatientSaving] = useState(false);
  const [query, setQuery] = useState("");
  const [artery, setArtery] = useState("all");
  const [exporting, setExporting] = useState(false);
  const [exportNote, setExportNote] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const { findings, status, error, save, remove } = useFindings(repository, activePatient?.id);
  const selected = selection ? getSegment(selection.id) : undefined;
  const finding = findings.find((item) => item.segmentId === selection?.id);
  const marked = useMemo(() => new Set(findings.map((item) => item.segmentId)), [findings]);
  const filteredFindings = findings.filter((item) => {
    const segment = getSegment(item.segmentId);
    return (artery === "all" || segment?.arteryGroup === artery) && (segment?.name.toLowerCase().includes(query.toLowerCase()) ?? false);
  });

  const navigate = (next: View) => { setSelection(null); setView(next !== "intake" && next !== "home" && next !== "records" && !activePatient ? "home" : next); };
  const openPatient = (patient: Patient) => { setActivePatient(patient); setRecordPatient(patient); setSelection(null); setView("records"); };
  const exportExcel = async (patient?: Patient) => {
    setExporting(true);
    setExportNote(null);
    try {
      const path = await patientRepository.exportExcel(patient ? { patientId: patient.id, label: patient.patient_code } : undefined);
      if (path) setExportNote({ kind: "ok", text: `Saved to ${path}` });
    } catch (cause) {
      setExportNote({ kind: "error", text: describeError(cause) });
    } finally {
      setExporting(false);
    }
  };

  const createPatient = async (data: NewPatient) => {
    setPatientSaving(true); setPatientError(null);
    try {
      const patient = await patientRepository.create(data);
      setPatients((current) => [...current, patient]);
      setActivePatient(patient); setRecordPatient(patient); setView("workspace");
    } catch (cause) {
      setPatientError(cause instanceof Error ? cause.message : "Unable to save patient. Please try again.");
    } finally { setPatientSaving(false); }
  };
  const select = (id: number, anchor: ScreenPoint) => setSelection((current) => current?.id === id ? null : { id, anchor });
  const edit = (id: number) => {
    setView("workspace");
    setSelection({ id, anchor: { x: window.innerWidth / 2, y: window.innerHeight / 2 }, fromSummary: true });
  };

  useLayoutEffect(() => {
    if (view !== "workspace" || !selection?.fromSummary) return;
    const bounds = document.querySelector<SVGSVGElement>(".coronary-map")?.getBoundingClientRect();
    const segment = getSegment(selection.id);
    if (!bounds || !segment) return;
    setSelection({ id: selection.id, anchor: {
      x: bounds.left + (segment.marker[0] / 1280) * bounds.width,
      y: bounds.top + (segment.marker[1] / 922) * bounds.height,
    } });
  }, [view, selection]);

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === "Escape") setSelection(null); };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, []);

  useEffect(() => {
    void patientRepository.list().then(setPatients).catch(() => setPatientError("Unable to load patient records."));
  }, []);

  if (view === "intake") return <LandingPage
    patients={patients}
    saving={patientSaving}
    error={patientError}
    onCreate={createPatient}
    onOpenPatient={openPatient}
    onHome={() => navigate("home")}
  />;

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="wordmark">PhilPCI-Registry</div>
      <nav className="side-nav" aria-label="Main navigation">
        {(["home", "workspace", "records", "findings", "summary"] as const).map((item) => <button key={item} className={view === item || (item === "records" && view === "dataform") ? "active" : ""} aria-current={view === item || (item === "records" && view === "dataform") ? "page" : undefined} onClick={() => navigate(item)}>
          <SidebarIcon name={item}/><span>{item === "home" ? "Home" : item === "workspace" ? "Workspace" : item === "records" ? "Patient records" : item === "findings" ? "Findings" : "Procedure summary"}</span>
        </button>)}
      </nav>
      <div className="sidebar-foot"><span className="local-indicator" aria-hidden="true"/><span><strong>Local workspace</strong><small>Data stored on this device</small></span></div>
    </aside>
    <div className="app-main">
      <header className="app-header"><div className="breadcrumb">PhilPCI-Registry <span>/</span> <strong>{view === "home" ? "Home" : view === "workspace" ? "Coronary map" : view === "records" ? "Patient records" : view === "findings" ? "Findings" : view === "dataform" ? "Data collection form" : "Procedure summary"}</strong></div><div className="header-actions"><div className="workspace-pill"><span/> Local workspace</div><button className="header-home" onClick={() => navigate("intake")}>Add patient</button></div></header>
      <main className="workspace">
        {error && <div className="alert" role="alert">{error}</div>}
        {view === "home" && <HomePage patients={patients} activePatient={activePatient} error={patientError} onAddPatient={() => navigate("intake")} onPatientRecords={() => navigate("records")} onOpenPatient={openPatient} onContinue={() => navigate("workspace")}/>}
        {view === "workspace" && <>
          <div className="page-title"><h1>Coronary map</h1><p>Select a vessel segment to record or edit a finding.</p></div>
          <div className="workspace-grid">
            <section className="map-panel" aria-label="Coronary anatomy">
              <CoronaryMap selectedId={selection?.id ?? null} findingSegmentIds={marked} onSelect={select}/>
              {selected && selection && <FindingPopover key={selected.id} segment={selected} anchor={selection.anchor} finding={finding} saving={status === "saving"} onClose={() => setSelection(null)} onSave={(draft: FindingDraft) => save({ ...draft, patientId: activePatient?.id }, finding)} onDelete={finding ? () => remove(finding.id) : undefined}/>}
            </section>
            <aside className="context-panel"><div className="active-patient-card"><span>Active patient</span><h2>{activePatient?.patient_code}</h2><dl><div><dt>Initials</dt><dd>{activePatient?.initials}</dd></div><div><dt>Age</dt><dd>{activePatient?.age ?? "Not specified"}</dd></div><div><dt>Weight</dt><dd>{activePatient?.weightKg ? `${activePatient.weightKg} kg` : "Not specified"}</dd></div><div><dt>Sex</dt><dd>{activePatient?.sex === "M" ? "Male" : activePatient?.sex === "F" ? "Female" : "Not specified"}</dd></div></dl><button onClick={() => { if (activePatient) openPatient(activePatient); }}>View patient record</button></div><h2>Current procedure</h2><ProcedureStatus count={findings.length}/><div className="recent-findings"><h3>Recent findings</h3>
              {findings.length === 0 ? <p className="empty-recent">No findings recorded yet. Select a vessel on the map to begin.</p> : findings.slice(-3).reverse().map((item) => <button key={item.id} onClick={() => edit(item.segmentId)}><span className="recent-dot"/><span><strong>{getSegment(item.segmentId)?.name}</strong><small>Type {item.lesionType} · {item.stenosisPercent}%</small></span><span className="recent-arrow" aria-hidden="true">›</span></button>)}
              <button className="review-link" onClick={() => navigate("findings")}>Review findings <span aria-hidden="true">→</span></button>
            </div></aside>
          </div>
        </>}
        {view === "records" && <>
          <div className="page-title"><h1>Patient records</h1><p>Select a patient to review details or continue coronary documentation.</p></div>
          {exportNote && <p className={`export-note ${exportNote.kind}`} role={exportNote.kind === "error" ? "alert" : "status"}>{exportNote.text}</p>}
          <div className="records-grid">
            <section className="content-card records-list"><div className="card-heading"><h2>Patients <span>({patients.length})</span></h2><div className="record-actions">{window.philPCI && <button className="table-action" disabled={exporting} onClick={() => void exportExcel()}>{exporting ? "Exporting…" : "Export all to Excel"}</button>}<button className="table-action" onClick={() => navigate("intake")}>Add patient</button></div></div>
              {patients.length === 0 ? <div className="empty-state"><h3>No patient records</h3><p>Add a patient to begin.</p></div> : <div className="record-buttons">{patients.map((patient) => <button key={patient.id} className={recordPatient?.id === patient.id ? "selected" : ""} onClick={() => { setRecordPatient(patient); setActivePatient(patient); }}><span><strong>{patient.patient_code}</strong><small>{patient.initials}</small></span><span aria-hidden="true">›</span></button>)}</div>}
            </section>
            <section className="content-card record-detail"><h2>Patient details</h2>{recordPatient ? <><div className="record-identity"><span>Patient code</span><strong>{recordPatient.patient_code}</strong></div><dl><div><dt>Initials</dt><dd>{recordPatient.initials}</dd></div><div><dt>Age</dt><dd>{recordPatient.age ?? "Not specified"}</dd></div><div><dt>Weight</dt><dd>{recordPatient.weightKg ? `${recordPatient.weightKg} kg` : "Not specified"}</dd></div><div><dt>Sex</dt><dd>{recordPatient.sex === "M" ? "Male" : recordPatient.sex === "F" ? "Female" : "Not specified"}</dd></div></dl><div className="record-actions"><button className="back-button" onClick={() => navigate("workspace")}>Open coronary map →</button><button className="table-action" onClick={() => navigate("dataform")}>Data collection form</button>{window.philPCI && <button className="table-action" disabled={exporting} onClick={() => void exportExcel(recordPatient)}>{exporting ? "Exporting…" : "Export patient to Excel"}</button>}</div></> : <p className="empty-recent">Select a patient record to see details.</p>}</section>
          </div>
        </>}
        {view === "dataform" && activePatient && <PatientDataForm
          patient={activePatient}
          onBack={() => navigate("records")}
          onSaved={(updated) => {
            setPatients((current) => current.map((item) => item.id === updated.id ? updated : item));
            setActivePatient(updated);
            setRecordPatient(updated);
          }}
        />}
        {view === "findings" && <>
          <div className="page-title"><h1>Findings</h1><p>Review documented coronary segments for the current procedure.</p></div>
          <div className="page-status"><ProcedureStatus count={findings.length}/></div>
          <section className="content-card"><div className="card-heading"><h2>Recorded findings <span>({findings.length})</span></h2><div className="table-filters"><input aria-label="Search segment" placeholder="Search segment" value={query} onChange={(event) => setQuery(event.target.value)}/><select aria-label="Filter artery" value={artery} onChange={(event) => setArtery(event.target.value)}><option value="all">All arteries</option><option value="LM">Left main</option><option value="LAD">LAD</option><option value="LCX">LCX</option><option value="RCA">RCA</option></select></div></div>
            <FindingsSummary findings={filteredFindings} onEdit={edit}/>
          </section><button className="back-button" onClick={() => navigate("workspace")}>← <span>Back to coronary map</span></button>
        </>}
        {view === "summary" && <>
          <div className="page-title"><h1>Procedure summary</h1><p>Review the findings recorded for this local procedure.</p></div>
          <div className="page-status"><ProcedureStatus count={findings.length}/></div>
          <div className="summary-grid"><section className="content-card summary-card"><h2>Coronary findings</h2>
            {findings.length === 0 ? <div className="empty-state"><h3>No findings recorded</h3><p>Select a coronary segment on the map to begin.</p></div> : findings.map((item) => <article className="summary-finding" key={item.id}><h3>{getSegment(item.segmentId)?.name}</h3><div className="summary-facts"><div><small>Lesion type</small><strong>Type {item.lesionType}</strong></div><div><small>Lesion length</small><strong>{item.lesionLengthMm} mm</strong></div><div><small>Stenosis</small><strong>{item.stenosisPercent}%</strong></div><div><small>Calcification</small><strong className="capitalize">{item.calcification}</strong></div></div><div className="intervention-summary"><small>Intervention performed</small><span>{interventionDetails(item.intervention)}</span></div>{item.notes && <div className="finding-notes"><small>Notes</small><span>{item.notes}</span></div>}</article>)}
          </section><aside className="content-card overview-card"><h2>Documentation overview</h2><div className="overview-row"><span>Segments with findings</span><strong>{findings.length}</strong></div><div className="overview-row"><span>Interventions recorded</span><strong>{findings.filter((item) => item.intervention.performed).length}</strong></div><div className="overview-row"><span>Segments without findings</span><strong>{coronarySegments.length - findings.length}</strong></div><p>This summary reflects entries saved in the local workspace.</p></aside></div>
          <FindingCharts findings={findings} totalSegments={coronarySegments.length}/>
          <button className="back-button" onClick={() => navigate("workspace")}>← <span>Return to coronary map</span></button>
        </>}
      </main>
    </div>
  </div>;
}
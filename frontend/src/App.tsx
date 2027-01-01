import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from "react";
import { AccountCard } from "./components/auth/AccountCard";
import { UsersPage } from "./components/auth/UsersPage";
import { Brand } from "./components/common/Brand";
import { UnsavedChangesDialog } from "./components/common/UnsavedChangesDialog";
import { CoronaryMap } from "./components/coronary/CoronaryMap";
import type { ScreenPoint } from "./components/coronary/CoronarySegment";
import { FindingPopover } from "./components/forms/FindingPopover";
import { PatientDataForm } from "./components/forms/PatientDataForm";
import { describeError } from "./components/forms/patientDataSchema";
import { LandingPage } from "./components/home/LandingPage";
import { HomePage } from "./components/home/HomePage";
import { FindingsPage } from "./components/summary/FindingsPage";
import { PatientSearch } from "./components/patients/PatientSearch";
import { DeletePatientDialog } from "./components/patients/DeletePatientDialog";
import { matchesPatient } from "./utils/patients";
import { coronarySegments, getSegment } from "./config/coronarySegments";
import { useFindings } from "./hooks/useFindings";
import type { FindingDraft } from "./models/finding";
import type { NewPatient, Patient } from "./models/pci";
import { ElectronFindingRepository } from "./repositories/ElectronFindingRepository";
import { LocalFindingRepository } from "./repositories/LocalFindingRepository";
import { patientRepository } from "./repositories/patientRepository";

const repository = window.philPCI ? new ElectronFindingRepository() : new LocalFindingRepository();
interface Selection { id: number; anchor: ScreenPoint; fromSummary?: boolean }
type View = "home" | "intake" | "workspace" | "records" | "findings" | "dataform" | "users";

function SidebarIcon({ name }: { name: View }) {
  if (name === "home") return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 11 9-8 9 8M5 10v11h14V10M9 21v-7h6v7"/></svg>;
  if (name === "workspace") return <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>;
  if (name === "findings") return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h8l4 4v14H5V3z"/><path d="M15 3v5h4M8 12h8M8 16h8"/></svg>;
  if (name === "users") return <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/></svg>;
  if (name === "records") return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v15H4zM8 5V3h8v2M8 10h8M8 14h5"/></svg>;
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5H5v16h14V5h-3M9 3h6l1 4H8zM8 12h8M8 16h6"/></svg>;
}

function ProcedureStatus({ count, interventions }: { count: number; interventions: number }) {
  return <div className="procedure-status" aria-label="Current procedure status">
    <div className="status-stat"><span className="status-icon" aria-hidden="true">▤</span><span><small>Findings recorded</small><strong>{count} <em>of {coronarySegments.length} segments</em></strong></span></div>
    <div className="status-stat"><span className="status-icon amber" aria-hidden="true">◷</span><span><small>Interventions recorded</small><strong>{interventions}</strong></span></div>
  </div>;
}

export function App({ username, isAdmin, onSignOut }: { username?: string; isAdmin?: boolean; onSignOut?: () => void } = {}) {
  const [dirty, setDirty] = useState(false);
  const [formSaving, setFormSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [view, setView] = useState<View>("home");
  const [patients, setPatients] = useState<Patient[]>([]);
  const [activePatient, setActivePatient] = useState<Patient | null>(null);
  const [recordPatient, setRecordPatient] = useState<Patient | null>(null);
  const [patientError, setPatientError] = useState<string | null>(null);
  const [patientSaving, setPatientSaving] = useState(false);
  const [patientQuery, setPatientQuery] = useState("");
  const [query, setQuery] = useState("");
  const [artery, setArtery] = useState("all");
  const [exporting, setExporting] = useState(false);
  const [exportNote, setExportNote] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Patient | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const { findings, status, error, save, remove, refresh } = useFindings(repository, activePatient?.id);
  const selected = selection ? getSegment(selection.id) : undefined;
  const finding = findings.find((item) => item.segmentId === selection?.id);
  const marked = useMemo(() => new Set(findings.map((item) => item.segmentId)), [findings]);
  const filteredFindings = findings.filter((item) => {
    const segment = getSegment(item.segmentId);
    return (artery === "all" || segment?.arteryGroup === artery) && (segment?.name.toLowerCase().includes(query.trim().toLowerCase()) ?? false);
  });

  const busy = status === "saving" || formSaving || patientSaving;
  const requestAction = useCallback((action: () => void) => {
    if (busy) return;
    if (dirty) setPendingAction(() => action); else action();
  }, [busy, dirty]);
  const navigate = (next: View) => requestAction(() => { setSelection(null); setDirty(false); setView(next); });
  const selectPatient = (patient: Patient) => {
    setActivePatient(patient); setRecordPatient(patient); setSelection(null); setDirty(false); setSavedAt(null);
    setQuery(""); setArtery("all"); setExportNote(null);
  };
  const choosePatient = (patient: Patient) => {
    if (patient.id === activePatient?.id) return;
    requestAction(() => { selectPatient(patient); if (view === "home") setView("findings"); });
  };
  const openFindings = (patient: Patient) => requestAction(() => { if (patient.id !== activePatient?.id) selectPatient(patient); setSelection(null); setDirty(false); setView("findings"); });
  const openPatient = (patient: Patient) => requestAction(() => { selectPatient(patient); setView("records"); });
  const visiblePatients = patients.filter((patient) => matchesPatient(patient, patientQuery));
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
  const askDelete = (patient: Patient) => {
    setDeleteError(null);
    setDeleteTarget(patient);
  };
  const closeDelete = () => {
    if (deleting) return;
    setDeleteTarget(null);
    setDeleteError(null);
  };
  const confirmDelete = async () => {
    const patient = deleteTarget;
    if (!patient || !window.philPCI) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await window.philPCI.deletePatient(patient.id, patient.patient_code);
      setPatients((current) => current.filter((item) => item.id !== patient.id));
      if (activePatient?.id === patient.id) setActivePatient(null);
      setRecordPatient(null);
      setSelection(null);
      setDirty(false);
      setSavedAt(null);
      setDeleteTarget(null);
      setExportNote({ kind: "ok", text: `Patient ${patient.patient_code} deleted.` });
    } catch (cause) {
      setDeleteError(describeError(cause));
    } finally {
      setDeleting(false);
    }
  };

  const createPatient = async (data: NewPatient) => {
    setPatientSaving(true); setPatientError(null);
    try {
      const patient = await patientRepository.create(data);
      setPatients((current) => [...current, patient]);
      setDirty(false); setActivePatient(patient); setRecordPatient(patient); setView("workspace");
    } catch (cause) {
      setPatientError(cause instanceof Error ? cause.message : "Unable to save patient. Please try again.");
    } finally { setPatientSaving(false); }
  };
  const select = (id: number, anchor: ScreenPoint) => requestAction(() => { setDirty(false); setSelection((current) => current?.id === id ? null : { id, anchor }); });
  const edit = (id: number) => requestAction(() => {
    setView("workspace");
    setSelection({ id, anchor: { x: window.innerWidth / 2, y: window.innerHeight / 2 }, fromSummary: true });
  });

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
    const closeOnEscape = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k" && !pendingAction && !busy) { event.preventDefault(); document.querySelector<HTMLInputElement>(".header-actions input[role=combobox]")?.focus(); }
      if (event.key === "Escape" && selection && !pendingAction) requestAction(() => { setSelection(null); setDirty(false); }); };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [selection, pendingAction, requestAction, busy]);

  useEffect(() => {
    const protectDraft = (event: BeforeUnloadEvent) => { if (dirty || busy) { event.preventDefault(); event.returnValue = ""; } };
    window.addEventListener("beforeunload", protectDraft);
    return () => window.removeEventListener("beforeunload", protectDraft);
  }, [dirty, busy]);

  useEffect(() => {
    void patientRepository.list().then(setPatients).catch(() => setPatientError("Unable to load patient records."));
  }, []);

  const unsavedDialog = pendingAction && <UnsavedChangesDialog onStay={() => setPendingAction(null)} onDiscard={() => { setDirty(false); setPendingAction(null); pendingAction(); }}/>;

  if (view === "intake") return <><LandingPage
    patients={patients}
    saving={patientSaving}
    error={patientError}
    onCreate={createPatient}
    onOpenPatient={openPatient}
    onHome={() => navigate("home")}
    onDirtyChange={setDirty}
  />{unsavedDialog}</>;

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="wordmark"><Brand/></div><div className="woven-band" aria-hidden="true"/>
      <nav className="side-nav" aria-label="Main navigation">
        {(["home", "records", "workspace", "findings"] as const).map((item) => <button key={item} className={view === item || (item === "records" && view === "dataform") ? "active" : ""} aria-current={view === item || (item === "records" && view === "dataform") ? "page" : undefined} onClick={() => navigate(item)}>
          <SidebarIcon name={item}/><span>{item === "home" ? "Dashboard" : item === "workspace" ? "Coronary map" : item === "records" ? "Patient records" : "Findings & summary"}</span>
        </button>)}
        {isAdmin && <button className={view === "users" ? "active" : ""} aria-current={view === "users" ? "page" : undefined} onClick={() => navigate("users")}><SidebarIcon name="users"/><span>Users</span></button>}
      </nav>
      {username && onSignOut && <AccountCard key={username} username={username} isAdmin={Boolean(isAdmin)} disabled={busy} onSignOut={() => requestAction(onSignOut)}/>}
    </aside>
    <div className="app-main">
      <header className="app-header"><div className="breadcrumb">PhilPCI-Registry <span>/</span> <strong>{view === "home" ? "Dashboard" : view === "workspace" ? "Coronary map" : view === "records" ? "Patient records" : view === "findings" ? "Findings & summary" : view === "users" ? "Users" : "Data collection form"}</strong></div>
        <div className="header-actions"><PatientSearch patients={patients} selected={activePatient} onSelect={choosePatient} shortcut disabled={busy}/><button className="header-home" disabled={busy} onClick={() => navigate("intake")}>Add patient</button></div>
      </header>
      {activePatient && view !== "users" && <div className="patient-ribbon" role="region" aria-label="Current patient"><div className="ribbon-identity"><span className="patient-avatar" aria-hidden="true">{activePatient.initials.slice(0, 2)}</span><div><span>Current patient</span><strong>{activePatient.patient_code}<small>{activePatient.initials} · {activePatient.age == null ? "Age not recorded" : `${activePatient.age} years`}</small></strong></div></div><span className={`save-state ${dirty ? "is-dirty" : ""}`} role="status"><i aria-hidden="true"/>{busy ? "Saving…" : dirty ? "Unsaved changes" : savedAt ? `Saved at ${savedAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : "No unsaved changes"}</span></div>}
      <main className="workspace">
        {error && <div className="alert" role="alert">{error}</div>}
        {view === "home" && <HomePage repository={repository} patients={patients} activePatient={activePatient} error={patientError} onAddPatient={() => navigate("intake")} onPatientRecords={() => navigate("records")} onOpenPatient={openFindings} onContinue={() => navigate("findings")}/>}
        {view === "workspace" && !activePatient && <><div className="page-title"><h1>Coronary map</h1><p>Select a patient using the header search to start documenting.</p></div><section className="content-card empty-state"><h2>Choose a patient first</h2><p>Search by patient code or initials, or add a new patient.</p><button className="back-button" onClick={() => navigate("intake")}>Add a patient</button></section></>}
        {view === "workspace" && activePatient && <>
          <div className="page-title"><h1>Coronary map</h1><p>Patient <strong>{activePatient.patient_code}</strong> · Select a vessel segment to record or edit a finding.</p></div>
          <div className="workspace-grid">
            <section className="map-panel" aria-label="Coronary anatomy">
              <CoronaryMap selectedId={selection?.id ?? null} findingSegmentIds={marked} onSelect={select}/>
              {selected && selection && <FindingPopover key={selected.id} segment={selected} anchor={selection.anchor} finding={finding} saving={status === "saving"} onDirtyChange={setDirty} onClose={() => requestAction(() => { setSelection(null); setDirty(false); })} onSave={async (draft: FindingDraft) => { if (await save({ ...draft, patientId: activePatient.id }, finding)) { setDirty(false); setSavedAt(new Date()); } }} onDelete={finding ? async () => { if (await remove(finding.id)) { setDirty(false); setSavedAt(new Date()); setSelection(null); } } : undefined}/>}
            </section>
            <aside className="context-panel"><div className="active-patient-card"><span>Active patient</span><h2>{activePatient?.patient_code}</h2><dl><div><dt>Initials</dt><dd>{activePatient?.initials}</dd></div><div><dt>Age</dt><dd>{activePatient?.age ?? "Not specified"}</dd></div><div><dt>Weight</dt><dd>{activePatient?.weightKg ? `${activePatient.weightKg} kg` : "Not specified"}</dd></div><div><dt>Sex</dt><dd>{activePatient?.sex === "M" ? "Male" : activePatient?.sex === "F" ? "Female" : "Not specified"}</dd></div></dl><button onClick={() => { if (activePatient) openPatient(activePatient); }}>View patient record</button></div><h2>Current procedure</h2><ProcedureStatus count={new Set(findings.map((item) => item.segmentId)).size} interventions={findings.filter((item) => item.intervention.performed).length}/><div className="recent-findings"><h3>Recent findings</h3>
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
              <label className="records-search">Search patient records<input type="search" placeholder="Patient code or initials" value={patientQuery} onChange={(event) => setPatientQuery(event.target.value)}/></label>
              <p className="section-description records-count">{visiblePatients.length} of {patients.length} patients</p>
              {patients.length === 0 ? <div className="empty-state"><h3>No patient records</h3><p>Add a patient to begin.</p></div> : visiblePatients.length === 0 ? <div className="empty-state"><h3>No matching patients</h3><p>Try another patient code or initials.</p><button className="table-action" onClick={() => setPatientQuery("")}>Clear search</button></div> : <div className="record-buttons">{visiblePatients.map((patient) => <button key={patient.id} className={recordPatient?.id === patient.id ? "selected" : ""} onClick={() => choosePatient(patient)}><span><strong>{patient.patient_code}</strong><small>{patient.initials}</small></span><span aria-hidden="true">›</span></button>)}</div>}
            </section>
            <section className="content-card record-detail"><h2>Patient details</h2>{recordPatient ? <><div className="record-identity"><span>Patient code</span><strong>{recordPatient.patient_code}</strong></div><dl><div><dt>Initials</dt><dd>{recordPatient.initials}</dd></div><div><dt>Age</dt><dd>{recordPatient.age ?? "Not specified"}</dd></div><div><dt>Weight</dt><dd>{recordPatient.weightKg ? `${recordPatient.weightKg} kg` : "Not specified"}</dd></div><div><dt>Sex</dt><dd>{recordPatient.sex === "M" ? "Male" : recordPatient.sex === "F" ? "Female" : "Not specified"}</dd></div></dl><div className="record-actions"><button className="back-button" onClick={() => navigate("workspace")}>Open coronary map →</button><button className="table-action" onClick={() => openFindings(recordPatient)}>View findings & summary</button><button className="table-action" onClick={() => navigate("dataform")}>Data collection form</button>{window.philPCI && <button className="table-action" disabled={exporting} onClick={() => void exportExcel(recordPatient)}>{exporting ? "Exporting…" : "Export patient to Excel"}</button>}</div>{window.philPCI && <div className="danger-zone"><div><strong>Delete this patient</strong><p>Permanently removes the patient and all linked findings and procedures.</p></div><button className="danger-button" disabled={busy || exporting} onClick={() => askDelete(recordPatient)}>Delete patient…</button></div>}</> : <p className="empty-recent">Select a patient record to see details.</p>}</section>
          </div>
        </>}
        {view === "dataform" && activePatient && <PatientDataForm
          patient={activePatient}
          onDirtyChange={setDirty}
          onSavingChange={setFormSaving}
          onBack={() => navigate("records")}
          onSaved={(updated) => {
            setDirty(false); setSavedAt(new Date());
            setPatients((current) => current.map((item) => item.id === updated.id ? updated : item));
            setActivePatient(updated);
            setRecordPatient(updated);
          }}
        />}
        {view === "users" && isAdmin && <UsersPage/>}
        {view === "findings" && <FindingsPage patients={patients} patient={activePatient} findings={findings}
          loading={status === "loading"} loadFailed={status === "error"} onRetry={() => void refresh()} saving={busy} query={query} artery={artery} filteredFindings={filteredFindings}
          onSelectPatient={choosePatient} onQuery={setQuery} onArtery={setArtery} onEdit={edit}
          onMap={() => navigate("workspace")} onAddPatient={() => navigate("intake")}/>}
      </main>
    </div>
    {unsavedDialog}
    {deleteTarget && <DeletePatientDialog patient={deleteTarget} deleting={deleting} exporting={exporting} error={deleteError} onCancel={closeDelete} onConfirm={() => void confirmDelete()} onExport={() => void exportExcel(deleteTarget)}/>}
  </div>;
}
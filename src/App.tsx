import { useMemo, useState } from "react";
import { CoronaryMap } from "./components/coronary/CoronaryMap";
import { FindingForm } from "./components/forms/FindingForm";
import { FindingsSummary } from "./components/summary/FindingsSummary";
import { getSegment } from "./config/coronarySegments";
import { useFindings } from "./hooks/useFindings";
import type { FindingDraft } from "./models/finding";
import { LocalFindingRepository } from "./repositories/LocalFindingRepository";

const repository = new LocalFindingRepository();
export function App() {
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [summary, setSummary] = useState(false);
  const { findings, status, error, save, remove } = useFindings(repository);
  const selected = selectedId ? getSegment(selectedId) : undefined;
  const finding = findings.find((item) => item.segmentId === selectedId);
  const marked = useMemo(() => new Set(findings.map((item) => item.segmentId)), [findings]);
  const edit = (id: number) => { setSelectedId(id); setSummary(false); };
  return <div className="app-shell"><header className="app-header"><div className="brand-mark">P</div><div><strong>PhilPCI</strong><span>Philippine PCI Registry</span></div><p>Coronary Procedure Registry</p></header>
    <main className="workspace"><div className="page-title"><div><span className="eyebrow">Phase 1 · Procedure entry</span><h1>Coronary Artery Map</h1><p>Select a coronary segment to record or review findings.</p></div><button onClick={() => setSummary(!summary)}>{summary ? "Return to map" : `View summary (${findings.length})`}</button></div>
      {error && <div className="alert" role="alert">{error}</div>}
      {summary ? <FindingsSummary findings={findings} onEdit={edit} onClose={() => setSummary(false)} /> : <div className="clinical-layout"><section className="map-panel"><CoronaryMap selectedId={selectedId} findingSegmentIds={marked} onSelect={setSelectedId} /><p className="clinical-note">Diagram boundaries are pending clinical validation. Use physician-determined findings only.</p></section><aside className="form-panel">{selected ? <FindingForm segment={selected} finding={finding} saving={status === "saving"} onSave={(draft: FindingDraft) => save(draft, finding)} onDelete={finding ? () => remove(finding.id) : undefined} /> : <div className="empty-panel"><div className="empty-icon" aria-hidden="true">+</div><h2>Select a segment</h2><p>Choose a vessel on the coronary map. You can use the mouse or Tab and Enter keys.</p></div>}</aside></div>}
    </main><footer>PhilPCI Frontend · Local development repository · No clinical decision support</footer></div>;
}

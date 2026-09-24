import { useEffect, useMemo, useState } from "react";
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
  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === "Escape") setSelectedId(null); };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, []);
  return <div className="app-shell"><header className="app-header"><div className="brand-mark">P</div><div><strong>PhilPCI</strong><span>Philippine PCI Registry</span></div><p>Coronary procedure</p></header>
    <main className="workspace"><div className="page-title"><div><span className="eyebrow">Procedure entry</span><h1>Coronary artery map</h1><p>Choose a labeled segment to record or review its findings.</p></div><button className="summary-button" onClick={() => setSummary(!summary)}>{summary ? "Back to map" : `Findings summary  ·  ${findings.length}`}</button></div>
      {error && <div className="alert" role="alert">{error}</div>}
      {summary ? <FindingsSummary findings={findings} onEdit={edit} onClose={() => setSummary(false)} /> : <section className="map-panel"><CoronaryMap selectedId={selectedId} findingSegmentIds={marked} onSelect={(id) => setSelectedId((current) => current === id ? null : id)} />
        {selected && <div id="finding-dropdown" className="finding-dropdown" role="region" aria-label={`${selected.name} finding editor`}><div className="dropdown-topline"><div><span className="eyebrow">Segment {selected.id}</span><strong>{selected.name}</strong></div><button type="button" aria-label="Close findings" onClick={() => setSelectedId(null)}>Close ×</button></div><FindingForm key={selected.id} segment={selected} finding={finding} saving={status === "saving"} onSave={(draft: FindingDraft) => save(draft, finding)} onDelete={finding ? () => remove(finding.id) : undefined} /></div>}</section>}
    </main></div>;
}

import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { CoronaryMap } from "./components/coronary/CoronaryMap";
import type { ScreenPoint } from "./components/coronary/CoronarySegment";
import { FindingPopover } from "./components/forms/FindingPopover";
import { LandingPage } from "./components/home/LandingPage";
import { FindingsSummary } from "./components/summary/FindingsSummary";
import { getSegment } from "./config/coronarySegments";
import { useFindings } from "./hooks/useFindings";
import type { FindingDraft } from "./models/finding";
import { ElectronFindingRepository } from "./repositories/ElectronFindingRepository";

const repository = new ElectronFindingRepository();
interface Selection { id: number; anchor: ScreenPoint; fromSummary?: boolean }
type View = "home" | "map" | "summary";

export function App() {
  const [selection, setSelection] = useState<Selection | null>(null);
  const [view, setView] = useState<View>("home");
  const { findings, status, error, save, remove } = useFindings(repository);
  const selected = selection ? getSegment(selection.id) : undefined;
  const finding = findings.find((item) => item.segmentId === selection?.id);
  const marked = useMemo(() => new Set(findings.map((item) => item.segmentId)), [findings]);

  const select = (id: number, anchor: ScreenPoint) => {
    setSelection((current) => current?.id === id ? null : { id, anchor });
  };
  const edit = (id: number) => {
    setView("map");
    setSelection({ id, anchor: { x: window.innerWidth / 2, y: window.innerHeight / 2 }, fromSummary: true });
  };

  useLayoutEffect(() => {
    if (view !== "map" || !selection?.fromSummary) return;
    const bounds = document.querySelector<SVGSVGElement>(".coronary-map")?.getBoundingClientRect();
    const segment = getSegment(selection.id);
    if (!bounds || !segment) return;
    setSelection({
      id: selection.id,
      anchor: {
        x: bounds.left + (segment.marker[0] / 1280) * bounds.width,
        y: bounds.top + (segment.marker[1] / 922) * bounds.height,
      },
    });
  }, [view, selection]);

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === "Escape") setSelection(null); };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, []);

  return <div className="app-shell">
    <header className="app-header"><div className="wordmark">PhilPCI<span>PCI Registry</span></div>{view === "home" ? <span className="header-context">Procedure registry</span> : <button className="header-home" onClick={() => { setSelection(null); setView("home"); }}>Home</button>}</header>
    <main className={view === "home" ? "landing-workspace" : "workspace"}>
      {view === "home" ? <LandingPage findingCount={findings.length} onOpenMap={() => setView("map")} onReview={() => setView("summary")} /> : <>
        {view === "map" && <div className="page-title">
          <div><h1>Coronary findings</h1><p>Select a vessel on the map to record a finding.</p></div>
          <button className="summary-button" onClick={() => { setSelection(null); setView("summary"); }}>Findings <span className="summary-count">{findings.length}</span></button>
        </div>}
        {error && <div className="alert" role="alert">{error}</div>}
        {view === "summary" ? <FindingsSummary findings={findings} onEdit={edit} onClose={() => setView("map")} /> :
          <section className="map-panel">
            <CoronaryMap selectedId={selection?.id ?? null} findingSegmentIds={marked} onSelect={select} />
            {selected && selection && <FindingPopover
              key={selected.id}
              segment={selected}
              anchor={selection.anchor}
              finding={finding}
              saving={status === "saving"}
              onClose={() => setSelection(null)}
              onSave={(draft: FindingDraft) => save(draft, finding)}
              onDelete={finding ? () => remove(finding.id) : undefined}
            />}
          </section>}
      </>}
    </main>
  </div>;
}
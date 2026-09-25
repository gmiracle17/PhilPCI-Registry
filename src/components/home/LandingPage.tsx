interface Props {
  findingCount: number;
  onOpenMap(): void;
  onReview(): void;
}

export function LandingPage({ findingCount, onOpenMap, onReview }: Props) {
  const hasFindings = findingCount > 0;
  return <section className="access-screen" aria-labelledby="access-title">
    <div className="access-intro">
      <div className="access-intro-copy">
        <p className="access-overline">Philippine PCI Registry</p>
        <h1>Coronary procedure documentation</h1>
        <p>Record lesions and interventions against the coronary map, then review the procedure summary.</p>
      </div>
      <p className="access-illustration-note">Phase 1 · Local procedure entry</p>
    </div>
    <div className="access-entry">
      <div className="access-card">
        <p className="access-card-kicker">Local workspace</p>
        <h2 id="access-title">Open local workspace</h2>
        <p className="access-description">Select coronary segments, enter findings, and review the procedure summary.</p>
        <div className="access-status" role="status">
          <span className="status-dot" aria-hidden="true" />
          <span><strong>Local mode</strong><small>No account sign-in is connected yet</small></span>
        </div>
        <button className="access-primary" onClick={onOpenMap}>
          {hasFindings ? "Continue procedure entry" : "Open coronary map"}
          <span aria-hidden="true">→</span>
        </button>
        {hasFindings && <button className="access-secondary" onClick={onReview}>Review saved findings</button>}
        <div className="access-divider" />
        <p className="access-data-note">{hasFindings ? `${findingCount} locally saved ${findingCount === 1 ? "finding" : "findings"}` : "No findings recorded yet"}. Entries on this device are not linked to a clinician account or synced to a registry.</p>
      </div>
    </div>
  </section>;
}

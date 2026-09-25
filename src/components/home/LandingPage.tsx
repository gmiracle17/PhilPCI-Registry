import coronaryImage from "../../../coronary-map.jpg";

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
        <h1>Coronary findings, clearly recorded.</h1>
        <p>A focused workspace for entering lesion and intervention details on the coronary map.</p>
      </div>
      <img className="access-illustration" src={coronaryImage} alt="" aria-hidden="true" />
      <p className="access-illustration-note">Coronary map · Segment boundaries pending clinical validation</p>
    </div>
    <div className="access-entry">
      <div className="access-card">
        <p className="access-card-kicker">Local workspace</p>
        <h2 id="access-title">Continue to PhilPCI</h2>
        <p className="access-description">Open the procedure entry workspace on this device.</p>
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

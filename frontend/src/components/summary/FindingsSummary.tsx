import { getSegment } from "../../config/coronarySegments";
import type { CoronaryFinding } from "../../models/finding";

interface Props { findings: CoronaryFinding[]; onEdit(segmentId: number): void; onClose(): void; }
export function FindingsSummary({ findings, onEdit, onClose }: Props) {
  return <section className="summary" aria-labelledby="summary-title"><div className="summary-header"><div><span className="eyebrow">Current procedure</span><h2 id="summary-title">Findings summary</h2></div><button onClick={onClose}>Back to map</button></div>
    {findings.length === 0 ? <div className="empty-summary"><h3>No findings recorded</h3><p>Select a coronary segment on the map to begin.</p></div> : <div className="summary-table-wrap"><table><thead><tr><th>Segment</th><th>Lesion</th><th>Length</th><th>Stenosis</th><th>Calcification</th><th>Intervention</th><th /></tr></thead><tbody>{findings.map((finding) => <tr key={finding.id}><td>{getSegment(finding.segmentId)?.name}</td><td>Type {finding.lesionType}</td><td>{finding.lesionLengthMm} mm</td><td>{finding.stenosisPercent}%</td><td className="capitalize">{finding.calcification}</td><td>{finding.intervention.performed ? "Yes" : "No"}</td><td><button className="link-button" onClick={() => onEdit(finding.segmentId)}>Edit</button></td></tr>)}</tbody></table></div>}
  </section>;
}

import { getSegment } from "../../config/coronarySegments";
import type { CoronaryFinding } from "../../models/finding";

interface Props { findings: CoronaryFinding[]; onEdit(segmentId: number): void }

export function FindingsSummary({ findings, onEdit }: Props) {
  if (findings.length === 0) return <div className="empty-state"><h3>No matching findings</h3><p>Select a vessel on the coronary map to record a finding, or change your filters.</p></div>;
  return <div className="summary-table-wrap"><table><thead><tr><th>Segment</th><th>Lesion type</th><th>Length</th><th>Stenosis</th><th>Calcification</th><th>Intervention</th><th>Action</th></tr></thead><tbody>
    {findings.map((finding) => <tr key={finding.id}>
      <td><strong>{getSegment(finding.segmentId)?.name}</strong><small>{getSegment(finding.segmentId)?.code}</small></td>
      <td>Type {finding.lesionType}</td><td>{finding.lesionLengthMm} mm</td><td>{finding.stenosisPercent}%</td>
      <td className="capitalize">{finding.calcification}</td><td>{finding.intervention.performed ? "Yes" : "No"}</td>
      <td><button className="table-action" onClick={() => onEdit(finding.segmentId)}>Edit</button></td>
    </tr>)}
  </tbody></table><p className="table-note">Select Edit to return to the coronary map and open that segment.</p></div>;
}

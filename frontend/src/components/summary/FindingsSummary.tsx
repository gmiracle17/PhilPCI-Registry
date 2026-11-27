import { getSegment } from "../../config/coronarySegments";
import type { CoronaryFinding } from "../../models/finding";

interface Props { findings: CoronaryFinding[]; onEdit(segmentId: number): void }

export function FindingsSummary({ findings, onEdit }: Props) {
  if (findings.length === 0) return <div className="empty-state"><h3>No matching findings</h3><p>Select a vessel on the coronary map to record a finding, or change your filters.</p></div>;
  return <div className="summary-table-wrap"><table><thead><tr><th>Segment</th><th>Lesion type</th><th>Length</th><th>Stenosis</th><th>Calcification</th><th>Intervention</th><th>Action</th></tr></thead><tbody>
    {findings.map((finding) => <tr key={finding.id}>
      <td className="finding-segment"><strong>{getSegment(finding.segmentId)?.name}</strong><small>{getSegment(finding.segmentId)?.code}</small>{finding.notes && <p className="finding-row-notes">{finding.notes}</p>}</td>
      <td>Type {finding.lesionType}</td><td>{finding.lesionLengthMm} mm</td><td>{finding.stenosisPercent}%</td>
      <td className="capitalize">{finding.calcification}</td><td className="finding-intervention">{finding.intervention.performed ? <><strong>{finding.intervention.deviceType?.replaceAll("-", " ") || "Performed"}</strong>{finding.intervention.deviceDiameterMm != null && <small>{finding.intervention.deviceDiameterMm} × {finding.intervention.deviceLengthMm ?? "—"} mm</small>}<small>{[finding.intervention.ivus && "IVUS", finding.intervention.oct && "OCT", finding.intervention.rotationalAtherectomy && "Rotational atherectomy", finding.intervention.orbitalAtherectomy && "Orbital atherectomy", finding.intervention.intravascularLithotripsy && "Intravascular lithotripsy"].filter(Boolean).join(" · ")}</small></> : <span className="no-intervention">Not performed</span>}</td>
      <td><button className="table-action" onClick={() => onEdit(finding.segmentId)}>Edit</button></td>
    </tr>)}
  </tbody></table><p className="table-note">Select Edit to return to the coronary map and open that segment.</p></div>;
}

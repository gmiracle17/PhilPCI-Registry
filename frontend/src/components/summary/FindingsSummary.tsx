import { getSegment } from "../../config/coronarySegments";
import type { CoronaryFinding } from "../../models/finding";

interface Props { findings: CoronaryFinding[]; onEdit(segmentId: number): void }

export function FindingsSummary({ findings, onEdit }: Props) {
  if (findings.length === 0) return <div className="empty-state"><h3>No matching findings</h3><p>Select a vessel on the coronary map to record a finding, or change your filters.</p></div>;
  return <div className="summary-table-wrap"><table role="table"><caption className="sr-only">Coronary findings and intervention details</caption><thead><tr><th scope="col">Segment</th><th scope="col">Lesion type</th><th scope="col">Length</th><th scope="col">Stenosis</th><th scope="col">Calcification</th><th scope="col">Intervention</th><th scope="col">Action</th></tr></thead><tbody>
    {findings.map((finding) => <tr key={finding.id}>
      <td className="finding-segment" data-label="Segment"><strong>{getSegment(finding.segmentId)?.name}</strong><small>{getSegment(finding.segmentId)?.code}</small>{finding.notes && <p className="finding-row-notes">{finding.notes}</p>}</td>
      <td data-label="Lesion type">Type {finding.lesionType}</td><td data-label="Length">{finding.lesionLengthMm} mm</td><td data-label="Stenosis">{finding.stenosisPercent}%</td>
      <td className="capitalize" data-label="Calcification">{finding.calcification}</td><td className="finding-intervention" data-label="Intervention">{finding.intervention.performed ? <><strong>{finding.intervention.deviceType?.replaceAll("-", " ") || "Performed"}</strong>{finding.intervention.deviceDiameterMm != null && <small>{finding.intervention.deviceDiameterMm} × {finding.intervention.deviceLengthMm ?? "—"} mm</small>}<small>{[finding.intervention.ivus && "IVUS", finding.intervention.oct && "OCT", finding.intervention.rotationalAtherectomy && "Rotational atherectomy", finding.intervention.orbitalAtherectomy && "Orbital atherectomy", finding.intervention.intravascularLithotripsy && "Intravascular lithotripsy"].filter(Boolean).join(" · ")}</small></> : <span className="no-intervention">Not performed</span>}</td>
      <td className="finding-row-action"><button className="table-action" onClick={() => onEdit(finding.segmentId)}>Edit</button></td>
    </tr>)}
  </tbody></table><p className="table-note">Select Edit to return to the coronary map and open that segment.</p></div>;
}

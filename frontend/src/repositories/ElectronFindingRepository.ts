import type { CoronaryFinding } from "../models/finding";
import type { FindingRepository } from "./FindingRepository";
import { patientForFinding, removeAssociation } from "./findingPatientScope";

const clean = (finding: CoronaryFinding): CoronaryFinding => ({
  ...finding,
  intervention: {
    ...finding.intervention,
    deviceType: finding.intervention.deviceType || undefined,
    deviceDiameterMm: finding.intervention.deviceDiameterMm ?? undefined,
    deviceLengthMm: finding.intervention.deviceLengthMm ?? undefined,
  },
});

// Findings saved before the backend stored the patient link only have a browser-side association.
// Link each one in the backend the first time it is loaded, then drop the browser copy.
function adopt(finding: CoronaryFinding): CoronaryFinding {
  if (finding.patientId != null) return finding;
  const patientId = patientForFinding(finding.id);
  if (patientId === undefined) return finding;
  void window.philPCI.saveFinding({ ...finding, patientId })
    .then(() => removeAssociation(finding.id))
    .catch(() => undefined);
  return { ...finding, patientId };
}

export class ElectronFindingRepository implements FindingRepository {
  getAll(patientId?: number) {
    return window.philPCI.listFindings().then((list) => {
      const findings = list.map(clean).map(adopt);
      return patientId === undefined ? findings : findings.filter((item) => item.patientId === patientId);
    });
  }
  getById(id: string) { return window.philPCI.getFinding(id).then(clean).catch(() => null); }
  save(finding: CoronaryFinding) {
    return window.philPCI.saveFinding(finding).then((saved) => clean({ ...saved, patientId: saved.patientId ?? finding.patientId }));
  }
  delete(id: string) { return window.philPCI.deleteFinding(id).then(() => { removeAssociation(id); }); }
}
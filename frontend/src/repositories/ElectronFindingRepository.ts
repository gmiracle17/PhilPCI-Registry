import type { CoronaryFinding } from "../models/finding";
import type { FindingRepository } from "./FindingRepository";
import { associateFinding, patientForFinding, removeAssociation } from "./findingPatientScope";

const clean = (finding: CoronaryFinding): CoronaryFinding => ({
  ...finding,
  intervention: {
    ...finding.intervention,
    deviceType: finding.intervention.deviceType || undefined,
    deviceDiameterMm: finding.intervention.deviceDiameterMm ?? undefined,
    deviceLengthMm: finding.intervention.deviceLengthMm ?? undefined,
  },
});

export class ElectronFindingRepository implements FindingRepository {
  getAll(patientId?: number) { return window.philPCI.listFindings().then((list) => list.map(clean).filter((item) => patientId === undefined || patientForFinding(item.id) === patientId)); }
  getById(id: string) { return window.philPCI.getFinding(id).then(clean).catch(() => null); }
  save(finding: CoronaryFinding) {
    const { patientId, ...backendFinding } = finding;
    return window.philPCI.saveFinding(backendFinding).then((saved) => {
      if (patientId !== undefined) associateFinding(saved.id, patientId);
      return clean({ ...saved, patientId });
    });
  }
  delete(id: string) { return window.philPCI.deleteFinding(id).then(() => { removeAssociation(id); }); }
}

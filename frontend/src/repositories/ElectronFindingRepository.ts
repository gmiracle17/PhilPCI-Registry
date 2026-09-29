import type { CoronaryFinding } from "../models/finding";
import type { FindingRepository } from "./FindingRepository";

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
  getAll() { return window.philPCI.listFindings().then((list) => list.map(clean)); }
  getById(id: string) { return window.philPCI.getFinding(id).then(clean).catch(() => null); }
  save(finding: CoronaryFinding) { return window.philPCI.saveFinding(finding).then(clean); }
  delete(id: string) { return window.philPCI.deleteFinding(id).then(() => undefined); }
}
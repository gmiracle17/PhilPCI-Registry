import type { CoronaryFinding } from "../models/finding";
export interface FindingRepository {
  getAll(patientId?: number): Promise<CoronaryFinding[]>;
  getById(id: string): Promise<CoronaryFinding | null>;
  save(finding: CoronaryFinding): Promise<CoronaryFinding>;
  delete(id: string): Promise<void>;
}

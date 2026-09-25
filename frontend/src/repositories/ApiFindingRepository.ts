import type { CoronaryFinding } from "../models/finding";
import { apiRequest } from "../api/apiClient";
import type { FindingRepository } from "./FindingRepository";
export class ApiFindingRepository implements FindingRepository {
  getAll() { return apiRequest<CoronaryFinding[]>("/findings/"); }
  getById(id: string) { return apiRequest<CoronaryFinding>(`/findings/${id}/`).catch(() => null); }
  save(finding: CoronaryFinding) { return apiRequest<CoronaryFinding>(`/findings/${finding.id}/`, { method: "PUT", body: JSON.stringify(finding) }); }
  delete(id: string) { return apiRequest<void>(`/findings/${id}/`, { method: "DELETE" }); }
}

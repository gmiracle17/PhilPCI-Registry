import type { CoronaryFinding } from "../models/finding";
import type { FindingRepository } from "./FindingRepository";

const KEY = "philpci.findings.v1";
export class LocalFindingRepository implements FindingRepository {
  async getAll(patientId?: number): Promise<CoronaryFinding[]> {
    try {
      const findings = JSON.parse(localStorage.getItem(KEY) ?? "[]") as CoronaryFinding[];
      return patientId === undefined ? findings : findings.filter((item) => item.patientId === patientId);
    } catch { return []; }
  }
  async getById(id: string): Promise<CoronaryFinding | null> { return (await this.getAll()).find((item) => item.id === id) ?? null; }
  async save(finding: CoronaryFinding): Promise<CoronaryFinding> {
    const findings = await this.getAll();
    const index = findings.findIndex((item) => item.id === finding.id);
    if (index >= 0) findings[index] = finding; else findings.push(finding);
    localStorage.setItem(KEY, JSON.stringify(findings)); return finding;
  }
  async delete(id: string): Promise<void> { localStorage.setItem(KEY, JSON.stringify((await this.getAll()).filter((item) => item.id !== id))); }
}

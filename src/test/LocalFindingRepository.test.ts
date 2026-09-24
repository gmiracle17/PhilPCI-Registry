import { beforeEach, describe, expect, it } from "vitest";
import type { CoronaryFinding } from "../models/finding";
import { LocalFindingRepository } from "../repositories/LocalFindingRepository";
const finding: CoronaryFinding = { id:"one", segmentId:3, lesionType:"B1", lesionLengthMm:18, stenosisPercent:80, calcification:"moderate", notes:"", intervention:{ performed:false, ivus:false, oct:false, rotationalAtherectomy:false, orbitalAtherectomy:false, intravascularLithotripsy:false }, createdAt:"2026-01-01", updatedAt:"2026-01-01" };
describe("LocalFindingRepository", () => {
  const repository = new LocalFindingRepository();
  beforeEach(() => localStorage.clear());
  it("saves and retrieves a finding", async () => { await repository.save(finding); expect(await repository.getById("one")).toEqual(finding); });
  it("updates a finding", async () => { await repository.save(finding); await repository.save({ ...finding, stenosisPercent:90 }); expect((await repository.getById("one"))?.stenosisPercent).toBe(90); });
  it("deletes a finding", async () => { await repository.save(finding); await repository.delete("one"); expect(await repository.getAll()).toEqual([]); });
});

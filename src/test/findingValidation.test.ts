import { describe, expect, it } from "vitest";
import type { FindingDraft } from "../models/finding";
import { validateFinding } from "../validation/findingValidation";

const draft = (overrides: Partial<FindingDraft> = {}): FindingDraft => ({ segmentId: 3, lesionType: "B1", lesionLengthMm: 18, stenosisPercent: 80, calcification: "moderate", notes: "", intervention: { performed: false, ivus: false, oct: false, rotationalAtherectomy: false, orbitalAtherectomy: false, intravascularLithotripsy: false }, ...overrides });
describe("finding validation", () => {
  it("rejects stenosis below zero", () => expect(validateFinding(draft({ stenosisPercent: -1 })).stenosisPercent).toBeDefined());
  it("rejects stenosis above 100", () => expect(validateFinding(draft({ stenosisPercent: 101 })).stenosisPercent).toBeDefined());
  it("accepts valid stenosis", () => expect(validateFinding(draft()).stenosisPercent).toBeUndefined());
  it("rejects an unentered stenosis", () => expect(validateFinding(draft({ stenosisPercent: Number.NaN })).stenosisPercent).toBeDefined());
  it("rejects negative lengths", () => expect(validateFinding(draft({ lesionLengthMm: -2 })).lesionLengthMm).toBeDefined());
});

import type { FindingDraft } from "../models/finding";
export type FindingErrors = Partial<Record<"lesionLengthMm" | "stenosisPercent" | "deviceDiameterMm" | "deviceLengthMm", string>>;
export function validateFinding(draft: FindingDraft): FindingErrors {
  const errors: FindingErrors = {};
  if (!Number.isFinite(draft.lesionLengthMm) || draft.lesionLengthMm < 0) errors.lesionLengthMm = "Enter a non-negative lesion length.";
  if (!Number.isFinite(draft.stenosisPercent) || draft.stenosisPercent < 0 || draft.stenosisPercent > 100) errors.stenosisPercent = "Stenosis must be between 0 and 100%.";
  if (draft.intervention.performed && (!draft.intervention.deviceDiameterMm || draft.intervention.deviceDiameterMm <= 0)) errors.deviceDiameterMm = "Enter a device diameter greater than 0.";
  if (draft.intervention.performed && (!draft.intervention.deviceLengthMm || draft.intervention.deviceLengthMm <= 0)) errors.deviceLengthMm = "Enter a device length greater than 0.";
  return errors;
}

export type LesionType = "A" | "B1" | "B2" | "C";
export type Calcification = "none" | "mild" | "moderate" | "severe";
export type DeviceType = "semi-compliant-balloon" | "non-compliant-balloon" | "drug-eluting-balloon" | "balloon" | "drug-eluting-stent" | "bare-metal-stent" | "other";

export interface Intervention {
  performed: boolean;
  deviceType?: DeviceType;
  deviceDiameterMm?: number;
  deviceLengthMm?: number;
  ivus: boolean;
  oct: boolean;
  rotationalAtherectomy: boolean;
  orbitalAtherectomy: boolean;
  intravascularLithotripsy: boolean;
}

export interface CoronaryFinding {
  id: string;
  patientId?: number;
  segmentId: number;
  lesionType: LesionType;
  lesionLengthMm: number;
  stenosisPercent: number;
  calcification: Calcification;
  notes: string;
  intervention: Intervention;
  createdAt: string;
  updatedAt: string;
}

export type FindingDraft = Omit<CoronaryFinding, "id" | "createdAt" | "updatedAt">;

export type SegmentCode =
  | "LMS" | "LAD" | "D1" | "D2" | "LCX" | "OM1" | "OM2" | "RCA" | "PLA" | "PDA";
export type LesionType = "A" | "B" | "C";
export type InterventionKind = "SCB" | "NCB" | "DES" | "DEB";

export interface Patient {
  id: number;
  initials: string;
  patient_code: string;
  age: number | null;
  sex: "M" | "F" | "";
  weightKg?: number | null;
}

export interface Intervention {
  id: number;
  kind: InterventionKind;
  device_type: string;
  diameter_mm: string | null;
  length_mm: string | null;
  final_stent_mla: string | null;
}

export interface Lesion {
  id: number;
  segment: SegmentCode;
  lesion_type: LesionType;
  length_mm: string;
  percent_stenosis: number | null;
  calcification: string;
  interventions: Intervention[];
}

export interface PciProcedure {
  id: number;
  patient: number;
  performed_at: string;
  interventional_cardiologist: string;
  used_ivus: boolean;
  used_oct: boolean;
  used_rotational_atherectomy: boolean;
  lesions: Lesion[];
}

export type NewPatient = Omit<Patient, "id">;
export type NewIntervention = Omit<Intervention, "id">;
export type NewLesion = Omit<Lesion, "id" | "interventions"> & {
  interventions?: NewIntervention[];
};
export type NewProcedure = Omit<PciProcedure, "id" | "lesions"> & {
  lesions?: NewLesion[];
};

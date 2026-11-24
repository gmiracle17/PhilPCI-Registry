import { CreatinineRow, EgfrRow, LipidRow, NtProBNPRow, TroponinRow } from "../components/forms/patientDataSchema";

export interface Patient {
  id: number;
  initials: string;
  patient_code: string;
  age: number | null;
  sex: "M" | "F" | "";
  weightKg?: number | null;
  height_cm?: string | number | null;
  weight_kg?: string | number | null;
}

export interface PciProcedure {
  id: number;
  patient: number;
  stemi_episode: number | null;
  performed_at: string | null;
  interventional_cardiologist: string;
  ira_revascularized: boolean;
  lmca_notes: string;
  lad_notes: string;
  diagonal_disease_notes: string;
  lcx_notes: string;
  om_disease_notes: string;
  rca_notes: string;
  syntax_score_post_ptca_ira: string | null;
  with_revascularization_non_culprit: boolean;
  date_of_non_ira_revascularization: string | null;
  non_ira_revascularized: string;
}

export type NewPatient = Omit<Patient, "id">;
export type NewProcedure = Pick<PciProcedure, "patient"> & Partial<Omit<PciProcedure, "id" | "patient">>;

export type PatientRow = Record<string, unknown> & { id?: number };

/** Full patient as returned by GET /api/patients/<id>/ */
export interface PatientRecord extends Patient {
  bmi: number | null;
  episodes: PatientRow[];
  procedures: (PatientRow & { complication?: PatientRow })[];
  comorbidities: { comorbidity_name: string; details: string | null }[];
  smoking_history?: PatientRow;
  alcohol_history?: PatientRow;
  prior_macce_records: PatientRow[];
  ecg_results: PatientRow[];
  ntprobnp_results: NtProBNPRow[];
  troponin_results: TroponinRow[];
  creatinine_results: CreatinineRow[];
  egfr_results: EgfrRow[];
  lipid_profile_results: LipidRow[];
  echocardiograms: PatientRow[];
  outcomes: PatientRow[];
}

/** Body for PATCH /api/patients/<id>/ (see PatientIntakeSerializer) */
export type PatientIntakePayload = Record<string, unknown>;
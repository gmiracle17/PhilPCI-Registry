export interface Patient {
  id: number;
  initials: string;
  patient_code: string;
  age: number | null;
  sex: "M" | "F" | "O" | "";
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

export interface TimedValueResult {
  id: number;
  patient: number;
  timestamp: string;
  value: string;
}

export interface TroponinResult {
  id: number;
  patient: number;
  timestamp: string;
  absolute_value: string;
  elevation_above_cutoff_fold: string | null;
}

export interface LipidProfileResult {
  id: number;
  patient: number;
  timestamp: string;
  total_cholesterol_mg_dl: string | null;
  total_cholesterol_mmol_l: string | null;
  triglycerides_mg_dl: string | null;
  triglycerides_mmol_l: string | null;
  ldl_mg_dl: string | null;
  ldl_mmol_l: string | null;
  vldl_mg_dl: string | null;
  vldl_mmol_l: string | null;
  hdl_mg_dl: string | null;
  hdl_mmol_l: string | null;
}

/** Full patient as returned by GET /api/patients/<id>/ (see PatientSerializer) */
export interface PatientRecord extends Patient {
  bmi: number | null;
  episodes: PatientRow[];
  procedures: PatientRow[];
  complications: PatientRow[];
  comorbidities: { comorbidity_name: string; details: string | null }[];
  smoking_history?: PatientRow;
  alcohol_history?: PatientRow;
  prior_macce_records: PatientRow[];
  ecg_results: PatientRow[];
  ntprobnp_results: TimedValueResult[];
  troponin_results: TroponinResult[];
  creatinine_results: TimedValueResult[];
  egfr_results: TimedValueResult[];
  lipid_profile_results: LipidProfileResult[];
  echocardiograms: PatientRow[];
  outcomes: PatientRow[];
}

/** Body for PATCH /api/patients/<id>/ (see PatientIntakeSerializer) */
export type PatientIntakePayload = Record<string, unknown>;
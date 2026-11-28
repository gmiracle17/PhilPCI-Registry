import type { NewPatient, Patient, PatientIntakePayload, PatientRecord } from "../models/pci";

const KEY = "philpci.patients.v1";
const WEIGHTS_KEY = "philpci.patient-weights.v1";

function weights(): Record<string, number | null> {
  try { return JSON.parse(localStorage.getItem(WEIGHTS_KEY) ?? "{}") as Record<string, number | null>; }
  catch { return {}; }
}

// In the desktop app the backend is the source of truth for weight.
// The localStorage fallback is only used when running in a plain browser.
function withWeight(patient: Patient): Patient {
  const stored = patient.weight_kg;
  if (stored !== null && stored !== undefined && stored !== "") return { ...patient, weightKg: Number(stored) };
  if (window.philPCI) return { ...patient, weightKg: null };
  return { ...patient, weightKg: weights()[patient.id] ?? patient.weightKg ?? null };
}

function localPatients(): Patient[] {
  try { return JSON.parse(localStorage.getItem(KEY) ?? "[]") as Patient[]; } catch { return []; }
}

const desktopOnly = () => new Error("The data collection form needs the desktop app and its backend.");

export const patientRepository = {
  list(): Promise<Patient[]> {
    return window.philPCI
      ? window.philPCI.listPatients().then((patients) => patients.map(withWeight))
      : Promise.resolve(localPatients().map(withWeight));
  },
  async create(data: NewPatient): Promise<Patient> {
    const { weightKg, ...backendData } = data;
    if (window.philPCI) {
      const patient = await window.philPCI.createPatient({ ...backendData, weight_kg: weightKg ?? null });
      return withWeight(patient);
    }
    const patients = localPatients();
    if (patients.some((patient) => patient.patient_code.toLowerCase() === data.patient_code.toLowerCase())) throw new Error("Patient code already exists.");
    const patient: Patient = { ...data, id: Math.max(0, ...patients.map((item) => item.id)) + 1 };
    localStorage.setItem(KEY, JSON.stringify([...patients, patient]));
    localStorage.setItem(WEIGHTS_KEY, JSON.stringify({ ...weights(), [patient.id]: weightKg ?? null }));
    return patient;
  },
  async getRecord(id: number): Promise<PatientRecord> {
    if (!window.philPCI) throw desktopOnly();
    return window.philPCI.getPatient(id);
  },
  async saveIntake(id: number, payload: PatientIntakePayload): Promise<PatientRecord> {
    if (!window.philPCI) throw desktopOnly();
    return window.philPCI.updatePatient(id, payload);
  },
  /** Asks where to save, then writes the workbook. Resolves to the saved path, or null if cancelled. */
  async exportExcel(options?: { patientId?: number; label?: string }): Promise<string | null> {
    if (!window.philPCI) throw new Error("Excel export needs the desktop app and its backend.");
    return window.philPCI.exportExcel(options);
  },
  /** Asks where to save, then writes the PDF. Resolves to the saved path, or null if cancelled. */
  async exportPdf(options: { html: string; label?: string }): Promise<string | null> {
    if (!window.philPCI) throw new Error("PDF export needs the desktop app.");
    return window.philPCI.exportPdf(options);
  },
  toPatient(record: PatientRecord): Patient {
    const { id, initials, patient_code, age, sex, weight_kg, height_cm } = record;
    return withWeight({ id, initials, patient_code, age, sex, weight_kg, height_cm });
  },
};
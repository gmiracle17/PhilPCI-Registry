import type { NewPatient, Patient } from "../models/pci";

const KEY = "philpci.patients.v1";
const WEIGHTS_KEY = "philpci.patient-weights.v1";

function weights(): Record<string, number | null> {
  try { return JSON.parse(localStorage.getItem(WEIGHTS_KEY) ?? "{}") as Record<string, number | null>; }
  catch { return {}; }
}

function withWeight(patient: Patient): Patient {
  return { ...patient, weightKg: weights()[patient.id] ?? patient.weightKg ?? null };
}

function localPatients(): Patient[] {
  try { return JSON.parse(localStorage.getItem(KEY) ?? "[]") as Patient[]; } catch { return []; }
}

export const patientRepository = {
  list(): Promise<Patient[]> {
    return window.philPCI
      ? window.philPCI.listPatients().then((patients) => patients.map(withWeight))
      : Promise.resolve(localPatients().map(withWeight));
  },
  async create(data: NewPatient): Promise<Patient> {
    const { weightKg, ...backendData } = data;
    if (window.philPCI) {
      const patient = await window.philPCI.createPatient(backendData);
      localStorage.setItem(WEIGHTS_KEY, JSON.stringify({ ...weights(), [patient.id]: weightKg ?? null }));
      return { ...patient, weightKg: weightKg ?? null };
    }
    const patients = localPatients();
    if (patients.some((patient) => patient.patient_code.toLowerCase() === data.patient_code.toLowerCase())) throw new Error("Patient code already exists.");
    const patient: Patient = { ...data, id: Math.max(0, ...patients.map((item) => item.id)) + 1 };
    localStorage.setItem(KEY, JSON.stringify([...patients, patient]));
    localStorage.setItem(WEIGHTS_KEY, JSON.stringify({ ...weights(), [patient.id]: weightKg ?? null }));
    return patient;
  },
};

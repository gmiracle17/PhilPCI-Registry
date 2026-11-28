import type { Patient } from "../models/pci";

export function matchesPatient(patient: Patient, query: string) {
  const terms = query.trim().toLowerCase().split(/\s+/);
  const text = `${patient.patient_code} ${patient.initials}`.toLowerCase();
  return terms.every((term) => text.includes(term));
}


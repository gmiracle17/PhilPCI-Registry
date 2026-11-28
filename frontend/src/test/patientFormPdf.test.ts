import { expect, it } from "vitest";
import { buildPatientFormHtml, displayValue } from "../components/forms/patientFormPdf";
import { CARDS, LAB_SECTIONS, toFormState } from "../components/forms/patientDataSchema";
import type { Patient, PatientRecord } from "../models/pci";

const patient = { id: 1, patient_code: "TEST-001", initials: "AB", age: 55, sex: "M" } as Patient;
const record = {
  id: 1, patient_code: "TEST-001", initials: "AB", age: 55, sex: "M", bmi: null,
  episodes: [], procedures: [], complications: [], comorbidities: [{ comorbidity_name: "Hypertension", details: null }],
  prior_macce_records: [], ecg_results: [], ntprobnp_results: [], troponin_results: [], creatinine_results: [],
  egfr_results: [], lipid_profile_results: [], echocardiograms: [], outcomes: [],
} as unknown as PatientRecord;

it("includes every form section and the patient identifiers", () => {
  const html = buildPatientFormHtml(patient, toFormState(record));
  for (const card of CARDS) expect(html).toContain(card.title.replace(/&/g, "&amp;"));
  for (const lab of LAB_SECTIONS) expect(html).toContain(lab.title);
  expect(html).toContain("TEST-001");
  expect(html).toContain("Hypertension");
});

it("escapes user-entered text so it cannot inject markup", () => {
  const state = toFormState(record);
  state.values["patient.initials"] = '<script>alert("x")</script>';
  const html = buildPatientFormHtml(patient, state);
  expect(html).not.toContain("<script>alert");
  expect(html).toContain("&lt;script&gt;");
});

it("formats select, boolean and empty values for reading", () => {
  const sex = CARDS[0].fields.find((field) => field.key === "patient.sex")!;
  const killip = CARDS.flatMap((card) => card.fields).find((field) => field.key === "episode.killip_class")!;
  expect(displayValue(sex, "F")).toBe("Female");
  expect(displayValue(killip, "II")).toBe("Class II");
  // Unanswered dropdowns print as a dash rather than the dropdown's placeholder text.
  expect(displayValue(sex, "")).toBe("—");
  expect(displayValue(killip, "")).toBe("—");
  expect(displayValue({ key: "x", label: "X", kind: "bool" }, "true")).toBe("Yes");
  expect(displayValue({ key: "x", label: "X", kind: "text" }, "  ")).toBe("—");
  expect(displayValue({ key: "x", label: "X", kind: "datetime" }, "2026-11-28T14:30")).toBe("2026-11-28 14:30");
});

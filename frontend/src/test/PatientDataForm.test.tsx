import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { PatientDataForm } from "../components/forms/PatientDataForm";
import { patientRepository } from "../repositories/patientRepository";
import type { PatientRecord } from "../models/pci";

const record: PatientRecord = {
  id: 1, patient_code: "TEST-001", initials: "AB", age: 55, sex: "M", bmi: null,
  episodes: [], procedures: [], complications: [], comorbidities: [], prior_macce_records: [], ecg_results: [],
  ntprobnp_results: [], troponin_results: [], creatinine_results: [], egfr_results: [], lipid_profile_results: [], echocardiograms: [], outcomes: [],
};
afterEach(() => vi.restoreAllMocks());
it("shows an inline age error and prevents an invalid save", async () => {
  vi.spyOn(patientRepository, "getRecord").mockResolvedValue(record);
  const save = vi.spyOn(patientRepository, "saveIntake");
  const dirty = vi.fn();
  const user = userEvent.setup();
  render(<PatientDataForm patient={record} onBack={vi.fn()} onSaved={vi.fn()} onDirtyChange={dirty}/>);
  const age = await screen.findByRole("spinbutton", { name: "Age" });
  await user.clear(age); await user.type(age, "150"); await user.tab();
  expect(age).toHaveAttribute("aria-invalid", "true");
  expect(age).toHaveAccessibleDescription("Enter an age between 0 and 120.");
  await user.click(screen.getByRole("button", { name: "Save patient data" }));
  expect(save).not.toHaveBeenCalled();
  expect(age).toHaveFocus();
  expect(dirty).toHaveBeenLastCalledWith(true);
});
it("exports the on-screen form to PDF, including unsaved edits", async () => {
  vi.spyOn(patientRepository, "getRecord").mockResolvedValue(record);
  const exportPdf = vi.spyOn(patientRepository, "exportPdf").mockResolvedValue("C:\\out\\form.pdf");
  const user = userEvent.setup();
  render(<PatientDataForm patient={record} onBack={vi.fn()} onSaved={vi.fn()}/>);
  const age = await screen.findByRole("spinbutton", { name: "Age" });
  await user.clear(age); await user.type(age, "61");
  await user.click(screen.getByRole("button", { name: "Export to PDF" }));
  await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("PDF saved to C:\\out\\form.pdf"));
  expect(exportPdf).toHaveBeenCalledWith(expect.objectContaining({ label: "TEST-001", html: expect.stringContaining("61") }));
});
it("resets the draft state only after a successful save", async () => {
  vi.spyOn(patientRepository, "getRecord").mockResolvedValue(record);
  vi.spyOn(patientRepository, "saveIntake").mockRejectedValueOnce(new Error("Network unavailable")).mockResolvedValueOnce({ ...record, age: 56 });
  const dirty = vi.fn();
  const user = userEvent.setup();
  render(<PatientDataForm patient={record} onBack={vi.fn()} onSaved={vi.fn()} onDirtyChange={dirty}/>);
  const age = await screen.findByRole("spinbutton", { name: "Age" });
  await user.clear(age); await user.type(age, "56");
  await user.click(screen.getByRole("button", { name: "Save patient data" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Network unavailable");
  expect(age).toHaveValue(56); expect(dirty).toHaveBeenLastCalledWith(true);
  await user.click(screen.getByRole("button", { name: "Save patient data" }));
  await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Patient data saved."));
  expect(dirty).toHaveBeenLastCalledWith(false);
});

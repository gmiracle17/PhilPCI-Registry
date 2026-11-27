import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { App } from "../App";

async function addPatient(user: ReturnType<typeof userEvent.setup>, code = "P-001") {
  const addButton = screen.queryByRole("button", { name: "Add new patient" });
  if (addButton) await user.click(addButton);
  await user.type(screen.getByLabelText("Patient code *"), code);
  await user.type(screen.getByLabelText("Initials *"), "JD");
  await user.type(screen.getByLabelText("Weight (kg)"), "68.5");
  await user.click(screen.getByRole("button", { name: /Save patient and open map/ }));
  await waitFor(() => expect(screen.getByRole("heading", { name: "Coronary map" })).toBeInTheDocument());
}

describe("home, patient intake, and coronary workflow", () => {
  it("requires patient intake before the map and opens an editor on segment selection", async () => {
    const user = userEvent.setup();
    render(<App />);
    expect(screen.getByRole("heading", { name: "Dashboard" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Add new patient" }));
    expect(screen.getByRole("heading", { name: "Add new patient" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Home" }));
    expect(screen.getByRole("heading", { name: "Dashboard" })).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Interactive coronary artery map" })).not.toBeInTheDocument();
    await addPatient(user);
    expect(screen.getByRole("heading", { name: "Coronary map" })).toBeInTheDocument();
    expect(screen.getAllByText("P-001").length).toBeGreaterThan(0);
    expect(screen.getByText("68.5 kg")).toBeInTheDocument();
    const map = screen.getByRole("group", { name: "Interactive coronary artery map" });
    expect(map.querySelector("image")?.getAttribute("href")).toMatch(/coronary-map\.jpg/);
    expect(map.querySelectorAll(".segment-line")).toHaveLength(11);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "3 — Mid LAD" }));
    const editor = screen.getByRole("dialog", { name: "Mid LAD finding editor" });
    await waitFor(() => expect(editor).not.toHaveStyle({ visibility: "hidden" }));
    expect(screen.queryByLabelText("Device diameter (mm)")).not.toBeInTheDocument();
    await user.click(screen.getByLabelText("Yes"));
    expect(screen.getByLabelText("Device diameter (mm)")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Close findings" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Add patient" }));
    expect(screen.getByRole("heading", { name: "Add new patient" })).toBeInTheDocument();
  });

  it("saves a finding and lets clinicians review and reopen it from Findings", async () => {
    const user = userEvent.setup();
    render(<App />);
    await addPatient(user);
    await user.click(screen.getByRole("button", { name: "3 — Mid LAD" }));
    await user.type(screen.getByLabelText("Lesion length (mm)"), "18");
    await user.type(screen.getByLabelText("Stenosis (%)"), "80");
    await user.click(screen.getByRole("button", { name: "Save finding" }));
    await waitFor(() => expect(screen.getByText("Saved finding")).toBeInTheDocument());
    expect(document.querySelector(".segment.is-selected .finding-marker")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Findings & summary", current: false }));
    expect(screen.getByRole("cell", { name: /Mid LAD/ })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Edit" }));
    expect(screen.getByRole("dialog", { name: "Mid LAD finding editor" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Findings & summary" }));
    expect(screen.getByRole("heading", { name: "Findings & summary" })).toBeInTheDocument();
    expect(screen.getByText("18 mm")).toBeInTheDocument();
  });

  it("supports keyboard selection and the segment picker", async () => {
    const user = userEvent.setup();
    render(<App />);
    await addPatient(user);
    const vessel = screen.getByRole("button", { name: "2 — Proximal LAD" });
    vessel.focus();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("dialog", { name: "Proximal LAD finding editor" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await user.selectOptions(screen.getByRole("combobox", { name: "Find a coronary segment" }), "8");
    expect(screen.getByRole("dialog", { name: "Mid RCA finding editor" })).toBeInTheDocument();
  });
  it("opens a patient record from the navigation and shows its details", async () => {
    const user = userEvent.setup();
    render(<App />);
    await addPatient(user, "P-002");
    await user.click(screen.getByRole("button", { name: "Patient records" }));
    expect(screen.getByRole("heading", { name: "Patient details" })).toBeInTheDocument();
    expect(screen.getByText("P-002", { selector: ".record-identity strong" })).toBeInTheDocument();
    expect(screen.getByText("68.5 kg")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Open coronary map/ }));
    expect(screen.getByRole("heading", { name: "Coronary map" })).toBeInTheDocument();
  });
  it("keeps each patient's findings separate in the frontend workspace", async () => {
    const user = userEvent.setup();
    render(<App />);
    await addPatient(user, "P-101");
    await user.click(screen.getByRole("button", { name: "3 — Mid LAD" }));
    await user.type(screen.getByLabelText("Lesion length (mm)"), "18");
    await user.type(screen.getByLabelText("Stenosis (%)"), "80");
    await user.click(screen.getByRole("button", { name: "Save finding" }));
    await waitFor(() => expect(screen.getByText("Saved finding")).toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: "Add patient" }));
    await addPatient(user, "P-102");
    expect(screen.getAllByText("P-102").length).toBeGreaterThan(0);
    expect(screen.getByText("No findings recorded yet. Select a vessel on the map to begin.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Patient records" }));
    await user.click(screen.getByRole("button", { name: /P-101JD/ }));
    await user.click(screen.getByRole("button", { name: /Open coronary map/ }));
    expect(screen.getByRole("button", { name: /Mid LAD, finding recorded/ })).toBeInTheDocument();
  });
});

const testPatients = [
  { id: 1, patient_code: "P-101", initials: "AB", age: 50, sex: "M" },
  { id: 2, patient_code: "P-202", initials: "CD", age: 65, sex: "F" },
];
function seedRegistry() {
  localStorage.setItem("philpci.patients.v1", JSON.stringify(testPatients));
  localStorage.setItem("philpci.findings.v1", JSON.stringify([
    { id: "one", patientId: 1, segmentId: 3, lesionType: "B1", lesionLengthMm: 18, stenosisPercent: 80, calcification: "moderate", notes: "First patient only", intervention: { performed: true, deviceType: "non-compliant-balloon", deviceDiameterMm: 3, deviceLengthMm: 20, ivus: true, oct: false, rotationalAtherectomy: false, orbitalAtherectomy: false, intravascularLithotripsy: false }, createdAt: "2026-11-27T00:00:00Z", updatedAt: "2026-11-27T00:00:00Z" },
    { id: "two", patientId: 2, segmentId: 3, lesionType: "A", lesionLengthMm: 9, stenosisPercent: 45, calcification: "none", notes: "Second patient only", intervention: { performed: false, ivus: false, oct: false, rotationalAtherectomy: false, orbitalAtherectomy: false, intravascularLithotripsy: false }, createdAt: "2026-11-27T00:00:00Z", updatedAt: "2026-11-27T00:00:00Z" },
  ]));
}

describe("dashboard and direct patient selection", () => {
  it("shows registry totals and charts across patients, then refreshes after a save", async () => {
    seedRegistry();
    const user = userEvent.setup();
    render(<App />);
    const totals = screen.getByRole("region", { name: "Registry totals" });
    await waitFor(() => expect(within(totals).getByText("Coronary findings").nextElementSibling).toHaveTextContent("2"));
    expect(within(totals).getByText("Patient records").nextElementSibling).toHaveTextContent("2");
    expect(within(totals).getByText("Patients with findings").nextElementSibling).toHaveTextContent("2");
    expect(within(totals).getByText("Interventions recorded").nextElementSibling).toHaveTextContent("1");
    expect(screen.getByRole("img", { name: /Findings by artery: Left main 0, LAD 2/ })).toBeInTheDocument();
    await user.type(screen.getByRole("combobox", { name: "Search patients" }), "P-101");
    await user.keyboard("{Enter}");
    await user.click(await screen.findByRole("button", { name: "Edit" }));
    await user.clear(screen.getByLabelText("Lesion length (mm)"));
    await user.type(screen.getByLabelText("Lesion length (mm)"), "22");
    await user.click(screen.getByRole("button", { name: "Update finding" }));
    await waitFor(() => expect(screen.getByText("Saved finding")).toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: "Dashboard" }));
    await waitFor(() => expect(screen.getByRole("img", { name: /Lesion type: Type A 1, Type B1 1/ })).toBeInTheDocument());
  });

  it("opens the combined summary without visiting records and switches patients in place", async () => {
    seedRegistry();
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole("button", { name: "Findings & summary" }));
    expect(screen.getByRole("heading", { name: "Select a patient to see their findings" })).toBeInTheDocument();
    const picker = screen.getByRole("combobox", { name: "Search patients in findings" });
    await user.type(picker, "ab");
    await user.keyboard("{Enter}");
    expect(await screen.findByText("First patient only")).toBeInTheDocument();
    expect(screen.getByRole("cell", { name: /non compliant balloon/i })).toBeInTheDocument();
    expect(screen.queryByText("Second patient only")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Procedure summary" })).not.toBeInTheDocument();
    await user.type(screen.getByRole("searchbox", { name: "Search segment" }), "Mid LAD");
    await user.type(picker, "p-202");
    await user.keyboard("{Enter}");
    expect(await screen.findByText("Second patient only")).toBeInTheDocument();
    expect(screen.queryByText("First patient only")).not.toBeInTheDocument();
    expect(screen.getByRole("searchbox", { name: "Search segment" })).toHaveValue("");
    expect(screen.getByRole("heading", { name: "Findings & summary" })).toBeInTheDocument();
  });

  it("filters patient records by code and initials and handles no matches", async () => {
    seedRegistry();
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole("button", { name: "Patient records" }));
    const search = screen.getByRole("searchbox", { name: "Search patient records" });
    await user.type(search, "cd");
    expect(screen.getByRole("button", { name: /P-202CD/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /P-101AB/ })).not.toBeInTheDocument();
    await user.clear(search);
    await user.type(search, "missing");
    expect(screen.getByRole("heading", { name: "No matching patients" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Clear search" }));
    expect(screen.getByRole("button", { name: /P-101AB/ })).toBeInTheDocument();
  });

  it("supports keyboard patient selection and Escape without changing patient", async () => {
    seedRegistry();
    const user = userEvent.setup();
    render(<App />);
    const search = screen.getByRole("combobox", { name: "Search patients" });
    await user.click(search);
    await user.keyboard("{ArrowDown}{Enter}");
    expect(await screen.findByText("Second patient only")).toBeInTheDocument();
    await user.type(search, "P-101");
    await user.keyboard("{Escape}");
    expect(search).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByText("Second patient only")).toBeInTheDocument();
  });
});

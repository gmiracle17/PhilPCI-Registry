import { render, screen, waitFor } from "@testing-library/react";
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
    expect(screen.getByRole("heading", { name: "Home" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Add new patient" }));
    expect(screen.getByRole("heading", { name: "Add new patient" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Home" }));
    expect(screen.getByRole("heading", { name: "Home" })).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Interactive coronary artery map" })).not.toBeInTheDocument();
    await addPatient(user);
    expect(screen.getByRole("heading", { name: "Coronary map" })).toBeInTheDocument();
    expect(screen.getByText("P-001")).toBeInTheDocument();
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
    await user.click(screen.getByRole("button", { name: "Findings", current: false }));
    expect(screen.getByRole("cell", { name: /Mid LAD/ })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Edit" }));
    expect(screen.getByRole("dialog", { name: "Mid LAD finding editor" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Procedure summary" }));
    expect(screen.getByRole("heading", { name: "Procedure summary" })).toBeInTheDocument();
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
    expect(screen.getByText("P-102")).toBeInTheDocument();
    expect(screen.getByText("No findings recorded yet. Select a vessel on the map to begin.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Patient records" }));
    await user.click(screen.getByRole("button", { name: /P-101JD/ }));
    await user.click(screen.getByRole("button", { name: /Open coronary map/ }));
    expect(screen.getByRole("button", { name: /Mid LAD, finding recorded/ })).toBeInTheDocument();
  });
});

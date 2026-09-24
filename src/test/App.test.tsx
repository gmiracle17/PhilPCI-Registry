import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { App } from "../App";

describe("coronary workflow", () => {
  it("selects a segment and reveals intervention fields progressively", async () => {
    const user = userEvent.setup(); render(<App />);
    await user.click(screen.getByRole("button", { name: "3 — Mid LAD" }));
    expect(screen.getByRole("heading", { name: "3. Mid LAD" })).toBeInTheDocument();
    expect(screen.queryByLabelText("Device diameter (mm)")).not.toBeInTheDocument();
    await user.click(screen.getByLabelText("Yes"));
    expect(screen.getByLabelText("Device diameter (mm)")).toBeInTheDocument();
  });
  it("saves a finding, shows a marker, and lists it in summary", async () => {
    const user = userEvent.setup(); render(<App />);
    await user.click(screen.getByRole("button", { name: "3 — Mid LAD" }));
    await user.clear(screen.getByLabelText("Lesion length (mm)")); await user.type(screen.getByLabelText("Lesion length (mm)"), "18");
    await user.clear(screen.getByLabelText("Stenosis (%)")); await user.type(screen.getByLabelText("Stenosis (%)"), "80");
    await user.click(screen.getByRole("button", { name: "Save finding" }));
    await waitFor(() => expect(screen.getByText("Saved")).toBeInTheDocument());
    expect(screen.getByRole("button", { name: /Mid LAD, finding recorded/ })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /View summary/ }));
    expect(screen.getByRole("cell", { name: "Mid LAD" })).toBeInTheDocument();
  });
});

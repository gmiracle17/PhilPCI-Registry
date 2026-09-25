import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { App } from "../App";

describe("coronary workflow", () => {
  it("selects a segment and reveals intervention fields progressively", async () => {
    const user = userEvent.setup(); render(<App />);
    expect(screen.getByRole("heading", { name: "Open local workspace" })).toBeInTheDocument();
    expect(screen.getByText("No account sign-in is connected yet")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Open coronary map/ }));
    const map = screen.getByRole("group", { name: "Interactive coronary artery map" });
    expect(map.querySelector("image")?.getAttribute("href")).toMatch(/coronary-map\.jpg/);
    expect(map.querySelectorAll(".segment-line")).toHaveLength(11);
    expect(screen.getByRole("combobox", { name: "Find a coronary segment" })).toBeInTheDocument();
    expect(map.querySelector(".segment-label")).not.toBeInTheDocument();
    expect(document.querySelector(".finding-popover")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "3 — Mid LAD" }));
    const editor = screen.getByRole("dialog", { name: "Mid LAD finding editor" });
    expect(editor).toBeInTheDocument();
    await waitFor(() => expect(editor).not.toHaveStyle({ visibility: "hidden" }));
    expect(document.querySelector(".map-panel > .finding-popover")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "3 — Mid LAD" })).toHaveAttribute("aria-expanded", "true");
    expect(screen.queryByLabelText("Device diameter (mm)")).not.toBeInTheDocument();
    await user.click(screen.getByLabelText("Yes"));
    expect(screen.getByLabelText("Device diameter (mm)")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Close findings" }));
    expect(document.querySelector(".finding-popover")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "3 — Mid LAD" }));
    await user.keyboard("{Escape}");
    expect(document.querySelector(".finding-popover")).not.toBeInTheDocument();
  });
  it("saves a finding, shows a marker, and lists it in summary", async () => {
    const user = userEvent.setup(); render(<App />);
    await user.click(screen.getByRole("button", { name: /Open coronary map/ }));
    await user.click(screen.getByRole("button", { name: "3 — Mid LAD" }));
    await user.clear(screen.getByLabelText("Lesion length (mm)")); await user.type(screen.getByLabelText("Lesion length (mm)"), "18");
    await user.clear(screen.getByLabelText("Stenosis (%)")); await user.type(screen.getByLabelText("Stenosis (%)"), "80");
    await user.click(screen.getByRole("button", { name: "Save finding" }));
    await waitFor(() => expect(screen.getByText("Saved finding")).toBeInTheDocument());
    expect(screen.getByRole("button", { name: /Mid LAD, finding recorded/ })).toBeInTheDocument();
    expect(document.querySelector(".segment.is-selected .finding-marker")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Findings/ }));
    expect(screen.getByRole("cell", { name: "Mid LAD" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Home" }));
    expect(screen.getByRole("button", { name: /Continue procedure entry/ })).toBeInTheDocument();
    expect(screen.getByText(/1 locally saved finding/)).toBeInTheDocument();
  });
  it("opens a vessel editor from the keyboard", async () => {
    const user = userEvent.setup(); render(<App />);
    await user.click(screen.getByRole("button", { name: /Open coronary map/ }));
    const vessel = screen.getByRole("button", { name: "2 — Proximal LAD" });
    vessel.focus();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("dialog", { name: "Proximal LAD finding editor" })).toBeInTheDocument();
  });
  it("can find a segment without precise pointer targeting", async () => {
    const user = userEvent.setup(); render(<App />);
    await user.click(screen.getByRole("button", { name: /Open coronary map/ }));
    await user.selectOptions(screen.getByRole("combobox", { name: "Find a coronary segment" }), "8");
    expect(screen.getByRole("dialog", { name: "Mid RCA finding editor" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "8 — Mid RCA" })).toHaveAttribute("aria-expanded", "true");
  });
});

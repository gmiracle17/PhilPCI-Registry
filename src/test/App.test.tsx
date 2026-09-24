import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { App } from "../App";

describe("coronary workflow", () => {
  it("selects a segment and reveals intervention fields progressively", async () => {
    const user = userEvent.setup(); render(<App />);
    const map = screen.getByRole("group", { name: "Interactive coronary artery map" });
    expect(map.querySelector("image")?.getAttribute("href")).toMatch(/coronary-map\.jpg/);
    expect(map.querySelectorAll(".segment-label")).toHaveLength(11);
    expect(screen.getByText("Prox RCA")).toBeInTheDocument();
    expect(document.querySelector(".finding-dropdown")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "3 — Mid LAD" }));
    expect(screen.getByRole("region", { name: "Mid LAD finding editor" })).toBeInTheDocument();
    expect(document.querySelector(".finding-dropdown")).toBeInTheDocument();
    expect(document.querySelector(".map-panel > .finding-dropdown")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "3 — Mid LAD" })).toHaveAttribute("aria-expanded", "true");
    expect(screen.queryByLabelText("Device diameter (mm)")).not.toBeInTheDocument();
    await user.click(screen.getByLabelText("Yes"));
    expect(screen.getByLabelText("Device diameter (mm)")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Close findings" }));
    expect(document.querySelector(".finding-dropdown")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "3 — Mid LAD" }));
    await user.keyboard("{Escape}");
    expect(document.querySelector(".finding-dropdown")).not.toBeInTheDocument();
  });
  it("saves a finding, shows a marker, and lists it in summary", async () => {
    const user = userEvent.setup(); render(<App />);
    await user.click(screen.getByRole("button", { name: "3 — Mid LAD" }));
    await user.clear(screen.getByLabelText("Lesion length (mm)")); await user.type(screen.getByLabelText("Lesion length (mm)"), "18");
    await user.clear(screen.getByLabelText("Stenosis (%)")); await user.type(screen.getByLabelText("Stenosis (%)"), "80");
    await user.click(screen.getByRole("button", { name: "Save finding" }));
    await waitFor(() => expect(screen.getByText("Saved")).toBeInTheDocument());
    expect(screen.getByRole("button", { name: /Mid LAD, finding recorded/ })).toBeInTheDocument();
    expect(document.querySelector(".segment.is-selected .segment-saved")).toHaveTextContent("✓");
    await user.click(screen.getByRole("button", { name: /Findings summary/ }));
    expect(screen.getByRole("cell", { name: "Mid LAD" })).toBeInTheDocument();
  });
});

import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { App } from "../App";

describe("map-first coronary workflow", () => {
  it("opens on the map and reveals the editor only after segment selection", async () => {
    const user = userEvent.setup();
    render(<App />);
    expect(screen.getByRole("heading", { name: "Coronary map" })).toBeInTheDocument();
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
  });

  it("saves a finding and lets clinicians review and reopen it from Findings", async () => {
    const user = userEvent.setup();
    render(<App />);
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
    const vessel = screen.getByRole("button", { name: "2 — Proximal LAD" });
    vessel.focus();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("dialog", { name: "Proximal LAD finding editor" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await user.selectOptions(screen.getByRole("combobox", { name: "Find a coronary segment" }), "8");
    expect(screen.getByRole("dialog", { name: "Mid RCA finding editor" })).toBeInTheDocument();
  });
});

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { FindingForm } from "../components/forms/FindingForm";
import { coronarySegments } from "../config/coronarySegments";

it("clears intervention details when the user changes the answer to No", async () => {
  const user = userEvent.setup();
  const onSave = vi.fn().mockResolvedValue(undefined);
  render(<FindingForm segment={coronarySegments[2]} saving={false} onSave={onSave} />);
  await user.type(screen.getByLabelText("Lesion length (mm)"), "18");
  await user.type(screen.getByLabelText("Stenosis (%)"), "80");
  await user.click(screen.getByLabelText("Yes"));
  await user.selectOptions(screen.getByLabelText("Device type"), "non-compliant-balloon");
  await user.type(screen.getByLabelText("Device diameter (mm)"), "3");
  await user.type(screen.getByLabelText("Device length (mm)"), "20");
  await user.click(screen.getByLabelText("IVUS"));
  await user.click(screen.getByLabelText("No"));
  await user.click(screen.getByRole("button", { name: "Save finding" }));
  expect(onSave).toHaveBeenCalledWith(expect.objectContaining({
    intervention: expect.objectContaining({ performed: false, deviceType: undefined, deviceDiameterMm: undefined, deviceLengthMm: undefined, ivus: false }),
  }));
});

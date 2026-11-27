import { expect, it } from "vitest";
import { filterFindingsByDate } from "../utils/dashboardDates";
import type { CoronaryFinding } from "../models/finding";

const item = (createdAt: string) => ({ createdAt } as CoronaryFinding);
it("includes the full custom end date in the user’s local timezone", () => {
  const rows = [item(new Date(2026, 10, 27, 23, 59, 59).toISOString()), item(new Date(2026, 10, 28, 0, 0, 0).toISOString()), item("invalid")];
  expect(filterFindingsByDate(rows, "custom", "2026-11-27", "2026-11-27")).toEqual([rows[0]]);
});
it("uses 30 calendar days including today and excludes future timestamps", () => {
  const now = new Date(2026, 10, 27, 12);
  const rows = [item(new Date(2026, 9, 29, 0).toISOString()), item(new Date(2026, 9, 28, 23, 59).toISOString()), item(new Date(2026, 10, 28).toISOString())];
  expect(filterFindingsByDate(rows, "30", "", "", now)).toEqual([rows[0]]);
});

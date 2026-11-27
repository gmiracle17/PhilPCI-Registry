import type { CoronaryFinding } from "../models/finding";
export type FindingPeriod = "all" | "30" | "90" | "custom";
export function filterFindingsByDate(findings: CoronaryFinding[], period: FindingPeriod, start: string, end: string, now = new Date()) {
  if (period === "all") return findings;
  const startTime = period === "custom" ? (start ? new Date(`${start}T00:00:00`).getTime() : -Infinity) : (() => {
    const boundary = new Date(now); boundary.setHours(0, 0, 0, 0); boundary.setDate(boundary.getDate() - (Number(period) - 1)); return boundary.getTime();
  })();
  // Use the next local midnight, exclusive, so the entire end date is included.
  const endTime = period === "custom" ? (end ? (() => { const boundary = new Date(`${end}T00:00:00`); boundary.setDate(boundary.getDate() + 1); return boundary.getTime(); })() : now.getTime() + 1) : now.getTime() + 1;
  return findings.filter((finding) => { const timestamp = Date.parse(finding.createdAt); return Number.isFinite(timestamp) && timestamp >= startTime && timestamp < endTime; });
}

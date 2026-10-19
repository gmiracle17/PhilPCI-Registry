const KEY = "philpci.finding-patients.v1";

function associations(): Record<string, number> {
  try { return JSON.parse(localStorage.getItem(KEY) ?? "{}") as Record<string, number>; }
  catch { return {}; }
}

export function patientForFinding(id: string): number | undefined {
  return associations()[id];
}

export function associateFinding(id: string, patientId: number): void {
  localStorage.setItem(KEY, JSON.stringify({ ...associations(), [id]: patientId }));
}

export function removeAssociation(id: string): void {
  const current = associations();
  delete current[id];
  localStorage.setItem(KEY, JSON.stringify(current));
}

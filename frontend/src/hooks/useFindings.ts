import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CoronaryFinding, FindingDraft } from "../models/finding";
import type { FindingRepository } from "../repositories/FindingRepository";

export function useFindings(repository: FindingRepository, patientId?: number) {
  const [findings, setFindings] = useState<CoronaryFinding[]>([]);
  const [status, setStatus] = useState<"loading" | "idle" | "saving" | "error">("loading");
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);
  const refresh = useCallback(async () => {
    const currentRequest = ++requestId.current;
    setFindings([]);
    if (patientId === undefined) { setStatus("idle"); return; }
    try {
      const next = await repository.getAll(patientId);
      if (currentRequest === requestId.current) { setFindings(next); setStatus("idle"); setError(null); }
    } catch {
      if (currentRequest === requestId.current) { setStatus("error"); setError("Unable to load findings. Please try again."); }
    }
  }, [repository, patientId]);
  useEffect(() => { void refresh(); }, [refresh]);
  const save = async (draft: FindingDraft, existing?: CoronaryFinding) => { setStatus("saving"); setError(null); try { const now = new Date().toISOString(); await repository.save({ ...draft, id: existing?.id ?? crypto.randomUUID(), createdAt: existing?.createdAt ?? now, updatedAt: now }); await refresh(); } catch { setStatus("error"); setError("Unable to save finding. Please try again."); } };
  const remove = async (id: string) => { setStatus("saving"); setError(null); try { await repository.delete(id); await refresh(); } catch { setStatus("error"); setError("Unable to delete finding. Please try again."); } };
  return useMemo(() => ({ findings, status, error, save, remove }), [findings, status, error]);
}

import { useEffect, useState } from "react";
import type { PciProcedure } from "../models/pci";
import { procedureRepository } from "../repositories/procedureRepository";

export function useProcedures() {
  const [procedures, setProcedures] = useState<PciProcedure[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    procedureRepository
      .list()
      .then(setProcedures)
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  return { procedures, loading, error };
}
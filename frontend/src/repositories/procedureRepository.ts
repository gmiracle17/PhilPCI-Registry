import type { NewProcedure, PciProcedure } from "../models/pci";

export const procedureRepository = {
  list: (): Promise<PciProcedure[]> => window.philPCI.listProcedures(),
  create: (data: NewProcedure): Promise<PciProcedure> => window.philPCI.createProcedure(data),
};
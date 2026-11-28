/// <reference types="vite/client" />

interface Window {
  philPCI: {
    platform: string;
    version: string;
    listPatients: () => Promise<import("./models/pci").Patient[]>;
    createPatient: (data: import("./models/pci").NewPatient) => Promise<import("./models/pci").Patient>;
    getPatient: (id: number) => Promise<import("./models/pci").PatientRecord>;
    updatePatient: (id: number, data: import("./models/pci").PatientIntakePayload) => Promise<import("./models/pci").PatientRecord>;
    exportExcel: (options?: { patientId?: number; label?: string }) => Promise<string | null>;
    exportPdf: (options: { html: string; label?: string }) => Promise<string | null>;
    listProcedures: () => Promise<import("./models/pci").PciProcedure[]>;
    createProcedure: (data: import("./models/pci").NewProcedure) => Promise<import("./models/pci").PciProcedure>;
    listFindings: () => Promise<import("./models/finding").CoronaryFinding[]>;
    getFinding: (id: string) => Promise<import("./models/finding").CoronaryFinding>;
    saveFinding: (finding: import("./models/finding").CoronaryFinding) => Promise<import("./models/finding").CoronaryFinding>;
    deleteFinding: (id: string) => Promise<null>;
  };
}
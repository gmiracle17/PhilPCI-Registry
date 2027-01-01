/// <reference types="vite/client" />

interface Window {
  philPCI: {
    platform: string;
    version: string;
    authStatus: () => Promise<{ needs_setup: boolean }>;
    login: (username: string, password: string) => Promise<{ username?: string; isAdmin?: boolean; error?: string }>;
    setupAccount: (username: string, password: string) => Promise<{ username?: string; isAdmin?: boolean; error?: string }>;
    logout: () => Promise<void>;
    listUsers: () => Promise<{ id: number; username: string; is_admin: boolean }[]>;
    createUser: (username: string, password: string, isAdmin: boolean) => Promise<{ error?: string }>;
    resetPassword: (id: number, password: string) => Promise<{ error?: string }>;
    onAuthExpired: (callback: () => void) => () => void;
    listPatients: () => Promise<import("./models/pci").Patient[]>;
    createPatient: (data: import("./models/pci").NewPatient) => Promise<import("./models/pci").Patient>;
    getPatient: (id: number) => Promise<import("./models/pci").PatientRecord>;
    updatePatient: (id: number, data: import("./models/pci").PatientIntakePayload) => Promise<import("./models/pci").PatientRecord>;
    exportExcel: (options?: { patientId?: number; label?: string }) => Promise<string | null>;
    listProcedures: () => Promise<import("./models/pci").PciProcedure[]>;
    createProcedure: (data: import("./models/pci").NewProcedure) => Promise<import("./models/pci").PciProcedure>;
    listFindings: () => Promise<import("./models/finding").CoronaryFinding[]>;
    getFinding: (id: string) => Promise<import("./models/finding").CoronaryFinding>;
    saveFinding: (finding: import("./models/finding").CoronaryFinding) => Promise<import("./models/finding").CoronaryFinding>;
    deleteFinding: (id: string) => Promise<null>;
    deletePatient: (id: number, label?: string) => Promise<boolean>;
  };
}
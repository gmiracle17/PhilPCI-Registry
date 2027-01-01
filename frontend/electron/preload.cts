import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("philPCI", {
  platform: process.platform,
  version: "0.1.0",
  authStatus: () => ipcRenderer.invoke("auth:status"),
  login: (username: string, password: string) => ipcRenderer.invoke("auth:login", username, password),
  setupAccount: (username: string, password: string) => ipcRenderer.invoke("auth:setup", username, password),
  logout: () => ipcRenderer.invoke("auth:logout"),
  listUsers: () => ipcRenderer.invoke("users:list"),
  createUser: (username: string, password: string, isAdmin: boolean) => ipcRenderer.invoke("users:create", username, password, isAdmin),
  resetPassword: (id: number, password: string) => ipcRenderer.invoke("users:password", id, password),
  onAuthExpired: (callback: () => void) => {
    const listener = () => callback();
    ipcRenderer.on("auth:expired", listener);
    return () => { ipcRenderer.removeListener("auth:expired", listener); };
  },
  listPatients: () => ipcRenderer.invoke("patients:list"),
  createPatient: (data: unknown) => ipcRenderer.invoke("patients:create", data),
  getPatient: (id: number) => ipcRenderer.invoke("patients:get", id),
  updatePatient: (id: number, data: unknown) => ipcRenderer.invoke("patients:update", id, data),
  deletePatient: (id: number, label?: string) => ipcRenderer.invoke("patients:delete", id, label),
  exportExcel: (options?: { patientId?: number; label?: string }) => ipcRenderer.invoke("export:excel", options),
  listProcedures: () => ipcRenderer.invoke("procedures:list"),
  createProcedure: (data: unknown) => ipcRenderer.invoke("procedures:create", data),
  listFindings: () => ipcRenderer.invoke("findings:list"),
  getFinding: (id: string) => ipcRenderer.invoke("findings:get", id),
  saveFinding: (finding: unknown) => ipcRenderer.invoke("findings:save", finding),
  deleteFinding: (id: string) => ipcRenderer.invoke("findings:delete", id),
});
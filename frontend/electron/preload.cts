import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("philPCI", {
  platform: process.platform,
  version: "0.1.0",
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
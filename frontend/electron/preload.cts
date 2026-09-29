import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("philPCI", {
  platform: process.platform,
  version: "0.1.0",
  listPatients: () => ipcRenderer.invoke("patients:list"),
  createPatient: (data: unknown) => ipcRenderer.invoke("patients:create", data),
  listProcedures: () => ipcRenderer.invoke("procedures:list"),
  createProcedure: (data: unknown) => ipcRenderer.invoke("procedures:create", data),
  listFindings: () => ipcRenderer.invoke("findings:list"),
  getFinding: (id: string) => ipcRenderer.invoke("findings:get", id),
  saveFinding: (finding: unknown) => ipcRenderer.invoke("findings:save", finding),
  deleteFinding: (id: string) => ipcRenderer.invoke("findings:delete", id),
});
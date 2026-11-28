import { app, BrowserWindow, dialog, ipcMain } from "electron";
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.dirname(fileURLToPath(import.meta.url));
const API = "http://127.0.0.1:8765/api";

async function api(endpoint: string, method = "GET", body?: unknown): Promise<unknown> {
  const res = await fetch(`${API}${endpoint}`, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`API ${res.status}: ${await res.text()}`);
  return res.status === 204 ? null : res.json();
}

function createWindow(): void {
  const window = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 720,
    backgroundColor: "#f7f8fa",
    title: "PhilPCI",
    webPreferences: {
      preload: path.join(root, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  const developmentUrl = process.env.VITE_DEV_SERVER_URL;
  if (developmentUrl) void window.loadURL(developmentUrl);
  else void window.loadFile(path.join(root, "../dist/index.html"));
}

void app.whenReady().then(() => {
  ipcMain.handle("patients:list", () => api("/patients/"));
  ipcMain.handle("patients:create", (_e, data) => api("/patients/", "POST", data));
  ipcMain.handle("patients:get", (_e, id: number) => api(`/patients/${Number(id)}/`));
  ipcMain.handle("patients:update", (_e, id: number, data) => api(`/patients/${Number(id)}/`, "PATCH", data));
  ipcMain.handle("export:excel", async (event, options?: { patientId?: number; label?: string }) => {
    const query = options?.patientId ? `?patient=${Number(options.patientId)}` : "";
    const res = await fetch(`${API}/patients/export/excel/${query}`);
    if (!res.ok) throw new Error(`API ${res.status}: ${await res.text()}`);
    const file = Buffer.from(await res.arrayBuffer());
    const label = (options?.label ?? "registry").replace(/[^\w-]+/g, "_");
    const saveOptions = {
      defaultPath: `philpci-${label}-${new Date().toLocaleDateString("en-CA")}.xlsx`,
      filters: [{ name: "Excel workbook", extensions: ["xlsx"] }],
    };
    const parent = BrowserWindow.fromWebContents(event.sender);
    const { canceled, filePath } = parent
      ? await dialog.showSaveDialog(parent, saveOptions)
      : await dialog.showSaveDialog(saveOptions);
    if (canceled || !filePath) return null;
    await writeFile(filePath, file);
    return filePath;
  });
  ipcMain.handle("export:pdf", async (event, options: { html: string; label?: string }) => {
    if (typeof options?.html !== "string" || !options.html) throw new Error("Nothing to export.");
    // Render in a hidden window with no preload and no scripts: the HTML is only ever laid out and printed.
    const printer = new BrowserWindow({
      show: false,
      webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false, javascript: false },
    });
    let pdf: Buffer;
    try {
      await printer.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(options.html)}`);
      pdf = await printer.webContents.printToPDF({
        pageSize: "A4",
        printBackground: true,
        displayHeaderFooter: true,
        headerTemplate: "<span></span>",
        footerTemplate: '<div style="width:100%;font-size:8px;text-align:center;color:#5b6778"><span class="pageNumber"></span> / <span class="totalPages"></span></div>',
      });
    } finally {
      printer.destroy();
    }
    const label = (options.label ?? "patient").replace(/[^\w-]+/g, "_");
    const saveOptions = {
      defaultPath: `philpci-${label}-${new Date().toLocaleDateString("en-CA")}.pdf`,
      filters: [{ name: "PDF document", extensions: ["pdf"] }],
    };
    const parent = BrowserWindow.fromWebContents(event.sender);
    const { canceled, filePath } = parent
      ? await dialog.showSaveDialog(parent, saveOptions)
      : await dialog.showSaveDialog(saveOptions);
    if (canceled || !filePath) return null;
    await writeFile(filePath, pdf);
    return filePath;
  });
  ipcMain.handle("procedures:list", () => api("/procedures/"));
  ipcMain.handle("procedures:create", (_e, data) => api("/procedures/", "POST", data));

  ipcMain.handle("findings:list", () => api("/findings/"));
  ipcMain.handle("findings:get", (_e, id: string) => api(`/findings/${encodeURIComponent(id)}/`));
  ipcMain.handle("findings:save", (_e, finding: { id: string }) =>
    api(`/findings/${encodeURIComponent(finding.id)}/`, "PUT", finding));
  ipcMain.handle("findings:delete", (_e, id: string) =>
    api(`/findings/${encodeURIComponent(id)}/`, "DELETE"));

  createWindow();
  app.on("activate", () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});

app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });
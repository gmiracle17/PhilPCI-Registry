import { app, BrowserWindow, dialog, ipcMain } from "electron";
import { spawn, execSync, type ChildProcess } from "node:child_process";
import { openSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import http from "node:http";
import path from "node:path";

const root = path.dirname(fileURLToPath(import.meta.url));
const BACKEND_PORT = 8765;
const API = `http://127.0.0.1:${BACKEND_PORT}/api`;

const isWin = process.platform === "win32";
const backendExe = isWin ? "backend.exe" : "backend";

let backend: ChildProcess | null = null;
let quitting = false;

function startBackend(): void {
  if (!app.isPackaged) return;
  const exe = path.join(process.resourcesPath, "backend", backendExe);
  const logFd = openSync(path.join(app.getPath("userData"), "backend-output.log"), "a");
  backend = spawn(exe, [], {
    env: {
      ...process.env,
      APP_DATA_DIR: app.getPath("userData"),
      BACKEND_PORT: String(BACKEND_PORT),
    },
    windowsHide: true,
    stdio: ["ignore", logFd, logFd],
  });
  backend.on("error", (err) => {
    dialog.showErrorBox("Backend failed to start", String(err));
  });
  backend.on("exit", (code) => {
    if (!quitting && code !== 0) {
      dialog.showErrorBox(
        "Backend stopped",
        `The backend exited unexpectedly (code ${code}).\nCheck backend-output.log and backend-error.log in:\n${app.getPath("userData")}`
      );
    }
  });
}

function waitForBackend(cb: () => void, tries = 100): void {
  http
    .get(`http://127.0.0.1:${BACKEND_PORT}/`, () => cb())
    .on("error", () => {
      if (tries <= 0) {
        dialog.showErrorBox(
          "Backend timeout",
          `The backend did not start.\nCheck backend-output.log and backend-error.log in:\n${app.getPath("userData")}`
        );
        app.quit();
        return;
      }
      setTimeout(() => waitForBackend(cb, tries - 1), 300);
    });
}

function stopBackend(): void {
  quitting = true;
  if (!backend?.pid) return;
  try {
    if (isWin) execSync(`taskkill /pid ${backend.pid} /T /F`);
    else backend.kill("SIGTERM");
  } catch {
    backend = null;
  }
  backend = null;
}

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

function registerIpc(): void {
  ipcMain.handle("patients:list", () => api("/patients/"));
  ipcMain.handle("patients:create", (_e, data) => api("/patients/", "POST", data));
  ipcMain.handle("patients:get", (_e, id: number) => api(`/patients/${Number(id)}/`));
  ipcMain.handle("patients:update", (_e, id: number, data) => api(`/patients/${Number(id)}/`, "PATCH", data));
  ipcMain.handle("patients:delete", async (_e, id: number) => {
    await api(`/patients/${Number(id)}/`, "DELETE");
    return true;
  });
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
  ipcMain.handle("procedures:list", () => api("/procedures/"));
  ipcMain.handle("procedures:create", (_e, data) => api("/procedures/", "POST", data));

  ipcMain.handle("findings:list", () => api("/findings/"));
  ipcMain.handle("findings:get", (_e, id: string) => api(`/findings/${encodeURIComponent(id)}/`));
  ipcMain.handle("findings:save", (_e, finding: { id: string }) =>
    api(`/findings/${encodeURIComponent(finding.id)}/`, "PUT", finding));
  ipcMain.handle("findings:delete", (_e, id: string) =>
    api(`/findings/${encodeURIComponent(id)}/`, "DELETE"));
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    const [win] = BrowserWindow.getAllWindows();
    if (win) {
      if (win.isMinimized()) win.restore();
      win.focus();
    }
  });

  void app.whenReady().then(() => {
    registerIpc();
    startBackend();
    if (app.isPackaged) waitForBackend(createWindow);
    else createWindow();

    app.on("activate", () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") {
      stopBackend();
      app.quit();
    }
  });
  app.on("before-quit", stopBackend);
  app.on("will-quit", stopBackend);
}
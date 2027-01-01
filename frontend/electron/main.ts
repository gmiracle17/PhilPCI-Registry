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
// Held only here, never in the page. Closing the app signs the user out.
let token: string | null = null;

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

function authHeaders(): Record<string, string> {
  return token ? { Authorization: `Token ${token}` } : {};
}

function checkSignedIn(res: Response): void {
  if (res.status !== 401) return;
  token = null;
  for (const win of BrowserWindow.getAllWindows()) win.webContents.send("auth:expired");
}

// Returns an error message instead of throwing, so the page can show it as written.
async function signIn(endpoint: "login" | "setup", username: string, password: string) {
  try {
    const res = await fetch(`${API}/auth/${endpoint}/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    const data = (await res.json()) as { token?: string; username?: string; is_admin?: boolean; detail?: string };
    if (!res.ok || !data.token) return { error: data.detail ?? "Sign-in failed." };
    token = data.token;
    return { username: data.username, isAdmin: data.is_admin === true };
  } catch {
    return { error: "Can't reach the local backend. Check that it is running, then try again." };
  }
}

// Like signIn, returns the backend's message so the page can show it as written.
async function manageUsers(endpoint: string, body: unknown) {
  const res = await fetch(`${API}/auth/users/${endpoint}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify(body),
  });
  checkSignedIn(res);
  if (res.ok) return {};
  const data = (await res.json().catch(() => ({}))) as { detail?: string };
  return { error: data.detail ?? "Couldn't save. Try again." };
}

async function api(endpoint: string, method = "GET", body?: unknown): Promise<unknown> {
  const res = await fetch(`${API}${endpoint}`, {
    method,
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  checkSignedIn(res);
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
  ipcMain.handle("auth:status", () => api("/auth/status/"));
  ipcMain.handle("auth:login", (_e, username: string, password: string) => signIn("login", username, password));
  ipcMain.handle("auth:setup", (_e, username: string, password: string) => signIn("setup", username, password));
  ipcMain.handle("users:list", () => api("/auth/users/"));
  ipcMain.handle("users:create", (_e, username: string, password: string, isAdmin: boolean) =>
    manageUsers("", { username, password, is_admin: isAdmin }));
  ipcMain.handle("users:password", (_e, id: number, password: string) =>
    manageUsers(`${Number(id)}/password/`, { password }));
  ipcMain.handle("auth:logout", async () => {
    try {
      await api("/auth/logout/", "POST");
    } finally {
      token = null;
    }
  });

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
    const res = await fetch(`${API}/patients/export/excel/${query}`, { headers: authHeaders() });
    checkSignedIn(res);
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
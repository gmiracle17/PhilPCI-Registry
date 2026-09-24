import { contextBridge } from "electron";

contextBridge.exposeInMainWorld("philPCI", {
  platform: process.platform,
  version: "0.1.0",
});

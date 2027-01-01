import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { AuthGate } from "./components/auth/AuthGate";
import "./styles/globals.css";
import "./styles/dashboard.css";
import "./styles/filipino-theme.css";
import "./styles/login.css";

createRoot(document.getElementById("root")!).render(<StrictMode><AuthGate /></StrictMode>);

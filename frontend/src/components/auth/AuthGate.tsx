import { useCallback, useEffect, useState } from "react";
import { App } from "../../App";
import { LoginPage } from "./LoginPage";

type State =
  | { step: "loading" }
  | { step: "unreachable" }
  | { step: "signedOut"; needsSetup: boolean; notice?: string }
  | { step: "signedIn"; username: string; isAdmin: boolean };

export function AuthGate() {
  // A plain browser has no backend connection here, so there is nothing to sign in to.
  const desktop = Boolean(window.philPCI);
  const [state, setState] = useState<State>({ step: "loading" });

  const check = useCallback(() => {
    setState({ step: "loading" });
    window.philPCI.authStatus()
      .then(({ needs_setup }) => setState({ step: "signedOut", needsSetup: needs_setup }))
      .catch(() => setState({ step: "unreachable" }));
  }, []);

  useEffect(() => {
    if (!desktop) return;
    check();
    return window.philPCI.onAuthExpired(() => setState({ step: "signedOut", needsSetup: false, notice: "Your session ended. Sign in again." }));
  }, [desktop, check]);

  if (!desktop) return <App />;

  if (state.step === "signedIn") return <App username={state.username} isAdmin={state.isAdmin} onSignOut={() => {
    void window.philPCI.logout().catch(() => undefined).then(() => setState({ step: "signedOut", needsSetup: false }));
  }} />;

  if (state.step === "loading") return <main className="login-screen"><p role="status">Opening PhilPCI…</p></main>;

  if (state.step === "unreachable") return <main className="login-screen"><div className="login-card">
    <p role="alert">Can't reach the local backend. Check that it is running.</p>
    <button className="login-submit" onClick={check}>Try again</button>
  </div></main>;

  return <LoginPage needsSetup={state.needsSetup} notice={state.notice} onSignedIn={(username, isAdmin) => setState({ step: "signedIn", username, isAdmin })} />;
}

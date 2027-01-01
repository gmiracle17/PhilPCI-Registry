import { useState, type FormEvent } from "react";
import { Brand } from "../common/Brand";

interface Props { needsSetup: boolean; notice?: string; onSignedIn: (username: string, isAdmin: boolean) => void }

export function LoginPage({ needsSetup, notice, onSignedIn }: Props) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (needsSetup && password !== confirm) { setError("The passwords don't match."); return; }
    setBusy(true);
    setError(null);
    const call = needsSetup ? window.philPCI.setupAccount : window.philPCI.login;
    const result = await call(username.trim(), password).catch(() => ({ error: "Sign-in failed. Try again.", username: undefined, isAdmin: false }));
    if (result.username) { onSignedIn(result.username, result.isAdmin === true); return; }
    setError(result.error ?? "Sign-in failed. Try again.");
    setBusy(false);
  };

  return <main className="login-screen">
    <form className="login-card" onSubmit={(event) => void submit(event)}>
      <Brand />
      <h1>{needsSetup ? "Create the first account" : "Sign in"}</h1>
      {needsSetup && <p>Keep this password safe. Use at least 8 characters, not only numbers.</p>}
      {notice && <p role="status">{notice}</p>}
      <label>Username<input value={username} onChange={(event) => setUsername(event.target.value)} autoComplete="username" autoFocus required maxLength={150} /></label>
      <label>Password<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={needsSetup ? "new-password" : "current-password"} required /></label>
      {needsSetup && <label>Confirm password<input type="password" value={confirm} onChange={(event) => setConfirm(event.target.value)} autoComplete="new-password" required /></label>}
      {error && <p className="login-error" role="alert">{error}</p>}
      <button className="login-submit" disabled={busy}>{busy ? "Please wait…" : needsSetup ? "Create account" : "Sign in"}</button>
    </form>
  </main>;
}

import { useCallback, useEffect, useState, type FormEvent } from "react";

type Account = { id: number; username: string; is_admin: boolean };

const roles = [
  { admin: false, title: "Standard user", detail: "Works with patient records." },
  { admin: true, title: "Administrator", detail: "Can also add accounts and reset passwords." },
];

export function UsersPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [target, setTarget] = useState<Account | null>(null);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const load = useCallback(() => {
    window.philPCI.listUsers().then(setAccounts).catch(() => setNote({ kind: "error", text: "Couldn't load accounts." }));
  }, []);
  useEffect(load, [load]);

  const choose = (account: Account | null) => { setTarget(account); setPassword(""); setConfirm(""); setNote(null); };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (password !== confirm) { setNote({ kind: "error", text: "The passwords don't match." }); return; }
    setBusy(true);
    setNote(null);
    const call = target
      ? window.philPCI.resetPassword(target.id, password)
      : window.philPCI.createUser(username.trim(), password, isAdmin);
    const { error } = await call.catch(() => ({ error: "Couldn't save. Try again." }));
    setBusy(false);
    if (error) { setNote({ kind: "error", text: error }); return; }
    setNote({ kind: "ok", text: target ? `Password changed for ${target.username}.` : `Account ${username.trim()} added.` });
    setTarget(null); setUsername(""); setPassword(""); setConfirm(""); setIsAdmin(false);
    load();
  };

  return <>
    <div className="page-title"><h1>Users</h1><p>Add accounts and reset passwords.</p></div>
    {note && <p className={`export-note ${note.kind}`} role={note.kind === "error" ? "alert" : "status"}>{note.text}</p>}
    <div className="records-grid">
      <section className="content-card">
        <h2>Accounts</h2>
        <ul className="user-list">{accounts.map((account) => <li key={account.id}>
          <span><strong>{account.username}</strong><small>{account.is_admin ? "Admin" : "User"}</small></span>
          <button className="table-action" onClick={() => choose(account)}>Reset password</button>
        </li>)}</ul>
      </section>
      <section className="content-card">
        <h2>{target ? `New password for ${target.username}` : "Add account"}</h2>
        <form className="user-form" onSubmit={(event) => void submit(event)}>
          {!target && <label>Username<input value={username} onChange={(event) => setUsername(event.target.value)} autoComplete="off" required maxLength={150} /></label>}
          <label>Password<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" required minLength={8} /></label>
          <label>Confirm password<input type="password" value={confirm} onChange={(event) => setConfirm(event.target.value)} autoComplete="new-password" required minLength={8} /></label>
          <small className="user-hint">At least 8 characters, not only numbers or a common password.</small>
          {!target && <fieldset className="role-options">
            <legend>Role</legend>
            {roles.map((role) => <label key={role.title} className="role-option">
              <input type="radio" name="role" checked={isAdmin === role.admin} onChange={() => setIsAdmin(role.admin)} />
              <span><strong>{role.title}</strong><small>{role.detail}</small></span>
            </label>)}
          </fieldset>}
          <div className="record-actions">
            <button className="back-button" disabled={busy}>{target ? "Change password" : "Add account"}</button>
            {target && <button type="button" className="table-action" onClick={() => choose(null)}>Cancel</button>}
          </div>
        </form>
      </section>
    </div>
  </>;
}

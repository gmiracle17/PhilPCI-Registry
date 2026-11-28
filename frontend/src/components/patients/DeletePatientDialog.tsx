import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import type { Patient } from "../../models/pci";

interface DeletePatientDialogProps {
  patient: Patient;
  deleting: boolean;
  exporting: boolean;
  error: string | null;
  onCancel: () => void;
  onConfirm: () => void;
  onExport: () => void;
}

export function DeletePatientDialog({ patient, deleting, exporting, error, onCancel, onConfirm, onExport }: DeletePatientDialogProps) {
  const [typed, setTyped] = useState("");
  const dialogRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const matches = typed.trim() === patient.patient_code;

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        if (!deleting) onCancel();
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = dialogRef.current?.querySelectorAll<HTMLElement>("button:not(:disabled), input:not(:disabled)");
      if (!focusable || focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [deleting, onCancel]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (matches && !deleting) onConfirm();
  };

  return <div className="confirm-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !deleting) onCancel(); }}>
    <div ref={dialogRef} className="confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="delete-title" aria-describedby="delete-description">
      <div className="confirm-header">
        <span className="confirm-icon" aria-hidden="true">!</span>
        <div>
          <h2 id="delete-title">Delete patient {patient.patient_code}?</h2>
          <p id="delete-description">This permanently deletes the patient record and all of their findings and procedures. This cannot be undone.</p>
        </div>
      </div>
      <div className="confirm-patient">
        <span><small>Patient code</small><strong>{patient.patient_code}</strong></span>
        <span><small>Initials</small><strong>{patient.initials}</strong></span>
        <span><small>Age</small><strong>{patient.age ?? "Not specified"}</strong></span>
      </div>
      <form onSubmit={submit}>
        <label className="confirm-field">
          <span>Type <strong>{patient.patient_code}</strong> to confirm</span>
          <input ref={inputRef} value={typed} onChange={(event) => setTyped(event.target.value)} autoComplete="off" spellCheck={false} disabled={deleting} aria-invalid={typed.length > 0 && !matches}/>
        </label>
        {error && <p className="confirm-error" role="alert">{error}</p>}
        <div className="confirm-actions">
          <button type="button" className="confirm-link" disabled={deleting || exporting} onClick={onExport}>{exporting ? "Exporting…" : "Export to Excel first"}</button>
          <span className="confirm-buttons">
            <button type="button" className="confirm-cancel" disabled={deleting} onClick={onCancel}>Cancel</button>
            <button type="submit" className="confirm-delete" disabled={!matches || deleting}>{deleting ? "Deleting…" : "Delete patient"}</button>
          </span>
        </div>
      </form>
    </div>
  </div>;
}
import { useId, useRef, useState } from "react";
import type { Patient } from "../../models/pci";
import { matchesPatient } from "../../utils/patients";

interface Props {
  patients: Patient[];
  selected: Patient | null;
  onSelect(patient: Patient): void;
  label?: string;
  disabled?: boolean;
  shortcut?: boolean;
}

export function PatientSearch({ patients, selected, onSelect, label = "Search patients", disabled = false, shortcut = false }: Props) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [highlighted, setHighlighted] = useState(0);
  const matches = patients.filter((patient) => matchesPatient(patient, query));
  const results = matches.slice(0, 8);
  const choose = (patient: Patient) => { onSelect(patient); setQuery(""); setOpen(false); setHighlighted(0); };
  return <div className="patient-search" onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}>
    <label htmlFor={id} className="sr-only">{label}</label>
    <div className="patient-search-field">
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/></svg>
      <input ref={input} id={id} aria-keyshortcuts={shortcut ? "Control+k Meta+k" : undefined} role="combobox" aria-autocomplete="list" aria-expanded={open} aria-controls={`${id}-results`}
        aria-activedescendant={open && results[highlighted] ? `${id}-${results[highlighted].id}` : undefined}
        autoComplete="off" placeholder="Search patient code or initials" value={query} disabled={disabled}
        onFocus={() => setOpen(true)} onClick={() => setOpen(true)}
        onChange={(event) => { setQuery(event.target.value); setHighlighted(0); setOpen(true); }}
        onKeyDown={(event) => {
          if (event.key === "Escape") { event.stopPropagation(); setOpen(false); }
          else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault(); setOpen(true);
            setHighlighted((current) => event.key === "ArrowDown" ? (open ? Math.max(0, Math.min(current + 1, results.length - 1)) : 0) : Math.max(0, current - 1));
          } else if (event.key === "Enter" && open && results[highlighted]) { event.preventDefault(); choose(results[highlighted]); }
        }}/>
      {query ? <button type="button" className="clear-patient-search" aria-label="Clear patient search" onMouseDown={(event) => event.preventDefault()} onClick={() => { setQuery(""); setHighlighted(0); setOpen(true); input.current?.focus(); }}>×</button> : shortcut && <kbd className="search-key" aria-hidden="true">Ctrl K</kbd>}
    </div>
    {open && <div className="patient-search-menu">
      <div className="search-menu-label">{query ? `${matches.length} matching patient${matches.length === 1 ? "" : "s"}` : "Switch patient"}</div>
      <ul id={`${id}-results`} role="listbox" aria-label="Patient matches">
        {results.map((patient, index) => <li key={patient.id} id={`${id}-${patient.id}`} role="option" aria-selected={selected?.id === patient.id}
          className={highlighted === index ? "highlighted" : ""} onMouseEnter={() => setHighlighted(index)}
          onMouseDown={(event) => event.preventDefault()} onClick={() => choose(patient)}>
          <span className="patient-avatar" aria-hidden="true">{patient.initials.slice(0, 2) || "P"}</span>
          <span><strong>{patient.patient_code}</strong><small>{patient.initials} · {patient.age == null ? "Age not recorded" : `${patient.age} years`}</small></span>
          {selected?.id === patient.id && <span className="selected-label">Selected</span>}
        </li>)}
      </ul>
      {results.length === 0 && <p className="search-empty">{patients.length ? "No patients found. Try another code or initials." : "No patients yet. Add a patient to get started."}</p>}
      {matches.length > results.length && <p className="search-empty">Type more to narrow the results.</p>}
    </div>}
  </div>;
}

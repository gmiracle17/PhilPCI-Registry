import { KIND_LABELS, SEGMENT_LABELS } from "../../config/pci";
import { useProcedures } from "../../hooks/useProcedures";

export default function ProcedureList() {
  const { procedures, loading, error } = useProcedures();

  if (loading) return <p>Loading…</p>;
  if (error) return <p>Could not load procedures: {error}</p>;
  if (procedures.length === 0) return <p>No procedures yet.</p>;

  return (
    <ul>
      {procedures.map((p) => (
        <li key={p.id}>
          <strong>Procedure #{p.id}</strong>, {new Date(p.performed_at).toLocaleString()}
          <ul>
            {p.lesions.map((l) => (
              <li key={l.id}>
                {SEGMENT_LABELS[l.segment]}: type {l.lesion_type}, {l.length_mm} mm
                {l.percent_stenosis !== null && `, ${l.percent_stenosis}% stenosis`}
                <ul>
                  {l.interventions.map((i) => (
                    <li key={i.id}>
                      {KIND_LABELS[i.kind]}
                      {i.device_type && ` (${i.device_type})`}
                      {i.diameter_mm && `, ${i.diameter_mm} × ${i.length_mm ?? "?"} mm`}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}
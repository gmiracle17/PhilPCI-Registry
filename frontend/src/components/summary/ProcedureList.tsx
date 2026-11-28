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
          <strong>Procedure #{p.id}</strong>, {p.performed_at ? new Date(p.performed_at).toLocaleString() : "Date not recorded"}
          {p.interventional_cardiologist && <p>Cardiologist: {p.interventional_cardiologist}</p>}
          <p>Lesion and intervention details are recorded in Findings.</p>
        </li>
      ))}
    </ul>
  );
}
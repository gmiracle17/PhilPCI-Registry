import { useEffect, useState, type FormEvent } from "react";
import type { CoronaryFinding, FindingDraft, LesionType, Calcification, DeviceType } from "../../models/finding";
import type { CoronarySegmentDefinition } from "../../config/coronarySegments";
import { validateFinding, type FindingErrors } from "../../validation/findingValidation";

const emptyDraft = (segmentId: number): FindingDraft => ({ segmentId, lesionType: "A", lesionLengthMm: 0, stenosisPercent: 0, calcification: "none", notes: "", intervention: { performed: false, ivus: false, oct: false, rotationalAtherectomy: false, orbitalAtherectomy: false, intravascularLithotripsy: false } });
interface Props { segment: CoronarySegmentDefinition; finding?: CoronaryFinding; saving: boolean; onSave(draft: FindingDraft): Promise<void>; onDelete?(): Promise<void>; }
export function FindingForm({ segment, finding, saving, onSave, onDelete }: Props) {
  const [draft, setDraft] = useState<FindingDraft>(() => finding ?? emptyDraft(segment.id));
  const [errors, setErrors] = useState<FindingErrors>({});
  useEffect(() => { setDraft(finding ?? emptyDraft(segment.id)); setErrors({}); }, [segment.id, finding]);
  const intervention = (patch: Partial<FindingDraft["intervention"]>) => setDraft((current) => ({ ...current, intervention: { ...current.intervention, ...patch } }));
  const submit = async (event: FormEvent) => { event.preventDefault(); const next = validateFinding(draft); setErrors(next); if (Object.keys(next).length === 0) await onSave(draft); };
  return <form className="finding-form" onSubmit={(event) => void submit(event)} noValidate>
    <div className="panel-heading"><div><span className="eyebrow">Selected segment</span><h2>{segment.id}. {segment.name}</h2></div>{finding && <span className="saved-badge">Saved</span>}</div>
    <fieldset><legend>Lesion information</legend><div className="form-grid">
      <label>Lesion type<select value={draft.lesionType} onChange={(e) => setDraft({ ...draft, lesionType: e.target.value as LesionType })}>{["A", "B1", "B2", "C"].map((v) => <option key={v}>{v}</option>)}</select></label>
      <label>Calcification<select value={draft.calcification} onChange={(e) => setDraft({ ...draft, calcification: e.target.value as Calcification })}>{["none", "mild", "moderate", "severe"].map((v) => <option key={v} value={v}>{v[0].toUpperCase() + v.slice(1)}</option>)}</select></label>
      <label>Lesion length (mm)<input aria-label="Lesion length (mm)" type="number" min="0" step="0.1" value={draft.lesionLengthMm} onChange={(e) => setDraft({ ...draft, lesionLengthMm: e.target.valueAsNumber })} />{errors.lesionLengthMm && <small className="error">{errors.lesionLengthMm}</small>}</label>
      <label>Stenosis (%)<input aria-label="Stenosis (%)" type="number" min="0" max="100" value={draft.stenosisPercent} onChange={(e) => setDraft({ ...draft, stenosisPercent: e.target.valueAsNumber })} />{errors.stenosisPercent && <small className="error">{errors.stenosisPercent}</small>}</label>
    </div><label>Notes<textarea rows={2} value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} /></label></fieldset>
    <fieldset><legend>Intervention</legend><div className="choice-row"><label><input type="radio" name="performed" checked={!draft.intervention.performed} onChange={() => intervention({ performed: false })} /> No</label><label><input type="radio" name="performed" checked={draft.intervention.performed} onChange={() => intervention({ performed: true })} /> Yes</label></div>
    {draft.intervention.performed && <div className="intervention-fields"><div className="form-grid">
      <label>Device type<select value={draft.intervention.deviceType ?? "drug-eluting-stent"} onChange={(e) => intervention({ deviceType: e.target.value as DeviceType })}><option value="drug-eluting-stent">Drug-eluting stent</option><option value="bare-metal-stent">Bare-metal stent</option><option value="balloon">Balloon</option><option value="other">Other</option></select></label>
      <label>Diameter (mm)<input aria-label="Device diameter (mm)" type="number" min="0.1" step="0.1" value={draft.intervention.deviceDiameterMm ?? ""} onChange={(e) => intervention({ deviceDiameterMm: e.target.valueAsNumber })} />{errors.deviceDiameterMm && <small className="error">{errors.deviceDiameterMm}</small>}</label>
      <label>Length (mm)<input aria-label="Device length (mm)" type="number" min="0.1" step="0.1" value={draft.intervention.deviceLengthMm ?? ""} onChange={(e) => intervention({ deviceLengthMm: e.target.valueAsNumber })} />{errors.deviceLengthMm && <small className="error">{errors.deviceLengthMm}</small>}</label>
    </div><div className="check-grid"><strong>Imaging</strong><label><input type="checkbox" checked={draft.intervention.ivus} onChange={(e) => intervention({ ivus: e.target.checked })} /> IVUS</label><label><input type="checkbox" checked={draft.intervention.oct} onChange={(e) => intervention({ oct: e.target.checked })} /> OCT</label><strong>Calcium therapy</strong><label><input type="checkbox" checked={draft.intervention.rotationalAtherectomy} onChange={(e) => intervention({ rotationalAtherectomy: e.target.checked })} /> Rotational atherectomy</label><label><input type="checkbox" checked={draft.intervention.orbitalAtherectomy} onChange={(e) => intervention({ orbitalAtherectomy: e.target.checked })} /> Orbital atherectomy</label><label><input type="checkbox" checked={draft.intervention.intravascularLithotripsy} onChange={(e) => intervention({ intravascularLithotripsy: e.target.checked })} /> Intravascular lithotripsy</label></div></div>}</fieldset>
    <div className="form-actions">{onDelete && <button type="button" className="danger" onClick={() => void onDelete()}>Delete finding</button>}<button type="submit" className="primary" disabled={saving}>{saving ? "Saving…" : finding ? "Update finding" : "Save finding"}</button></div>
  </form>;
}

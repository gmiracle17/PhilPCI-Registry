import type { CoronarySegmentDefinition } from "../../config/coronarySegments";

interface Props { segment: CoronarySegmentDefinition; selected: boolean; hasFinding: boolean; onSelect(id: number): void; onHover(segment: CoronarySegmentDefinition | null): void; }
export function CoronarySegment({ segment, selected, hasFinding, onSelect, onHover }: Props) {
  const select = () => onSelect(segment.id);
  return <g className={`segment ${selected ? "is-selected" : ""} ${hasFinding ? "has-finding" : ""}`} role="button" tabIndex={0} aria-expanded={selected} aria-controls="finding-dropdown" aria-label={`${segment.id} — ${segment.name}${hasFinding ? ", finding recorded" : ""}`} onMouseEnter={() => onHover(segment)} onMouseLeave={() => onHover(null)} onFocus={() => onHover(segment)} onBlur={() => onHover(null)} onClick={select} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); select(); } }}>
    <title>{segment.id} — {segment.name}</title>
    <path className="segment-hit" d={segment.path} />
    <path id={segment.svgPathId} className="segment-line" d={segment.path} />
    {hasFinding && <g className="finding-marker" transform={`translate(${segment.marker[0]} ${segment.marker[1]})`} aria-hidden="true"><circle r="11" /><path d="M-5 0h10M0-5v10" /></g>}
  </g>;
}

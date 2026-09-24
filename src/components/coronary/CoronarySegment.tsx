import type { CoronarySegmentDefinition } from "../../config/coronarySegments";

interface Props { segment: CoronarySegmentDefinition; selected: boolean; hasFinding: boolean; onSelect(id: number): void; onHover(segment: CoronarySegmentDefinition | null): void; }
export function CoronarySegment({ segment, selected, hasFinding, onSelect, onHover }: Props) {
  const select = () => onSelect(segment.id);
  const [labelX, labelY] = segment.label;
  const labelWidth = Math.max(142, segment.shortName.length * 10 + 73);
  return <g className={`segment ${selected ? "is-selected" : ""} ${hasFinding ? "has-finding" : ""}`} role="button" tabIndex={0} aria-expanded={selected} aria-controls="finding-dropdown" aria-label={`${segment.id} — ${segment.name}${hasFinding ? ", finding recorded" : ""}`} onMouseEnter={() => onHover(segment)} onMouseLeave={() => onHover(null)} onFocus={() => onHover(segment)} onBlur={() => onHover(null)} onClick={select} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); select(); } }}>
    <title>{segment.id} — {segment.name}</title>
    <path className="segment-hit" d={segment.path} />
    <path id={segment.svgPathId} className="segment-line" d={segment.path} />
    <line className="segment-leader" x1={segment.marker[0]} y1={segment.marker[1]} x2={labelX + labelWidth / 2} y2={labelY + 23} />
    <circle className="segment-anchor" cx={segment.marker[0]} cy={segment.marker[1]} r="5" />
    <g className="segment-label" aria-hidden="true">
      <rect x={labelX} y={labelY} width={labelWidth} height="46" rx="8" />
      <circle cx={labelX + 23} cy={labelY + 23} r="16" />
      <text className="segment-number" x={labelX + 23} y={labelY + 29}>{segment.id}</text>
      <text className="segment-name" x={labelX + 50} y={labelY + 29}>{segment.shortName}</text>
      {hasFinding && <text className="segment-saved" x={labelX + labelWidth - 18} y={labelY + 29}>✓</text>}
    </g>
  </g>;
}

import { useState } from "react";
import { coronarySegments, type CoronarySegmentDefinition } from "../../config/coronarySegments";
import { CoronarySegment } from "./CoronarySegment";

interface Props { selectedId: number | null; findingSegmentIds: ReadonlySet<number>; onSelect(id: number): void; }
export function CoronaryMap({ selectedId, findingSegmentIds, onSelect }: Props) {
  const [hovered, setHovered] = useState<CoronarySegmentDefinition | null>(null);
  return <div className="map-wrap">
    <div className="map-status" aria-live="polite">{hovered ? `${hovered.id} — ${hovered.name}` : "Hover or focus a vessel to identify it"}</div>
    {/* Interactive SVG derived from client-provided coronary map reference. Final coronary segment boundaries remain subject to clinical validation. */}
    <svg className="coronary-map" viewBox="60 120 1080 760" role="group" aria-label="Interactive coronary artery map">
      <g className="context-vessels" aria-hidden="true">
        <path d="M260 275 C280 245 320 230 390 210 M390 210 L390 140 M390 140 C390 115 560 115 560 140 L560 190" />
        <path d="M780 330 C725 350 700 390 710 445 M820 415 C765 430 735 470 740 530 M885 225 C920 200 970 200 1010 230 M940 255 C1000 245 1040 265 1080 300 M1075 315 C1110 330 1120 350 1130 375" />
        <path d="M145 445 C185 500 235 520 315 525 M245 670 C320 655 390 650 455 650 M555 690 C615 670 670 665 720 685 M500 835 C545 850 610 845 665 825" />
      </g>
      {coronarySegments.map((segment) => <CoronarySegment key={segment.id} segment={segment} selected={selectedId === segment.id} hasFinding={findingSegmentIds.has(segment.id)} onSelect={onSelect} onHover={setHovered} />)}
    </svg>
    <div className="map-legend"><span><i className="legend-selected" /> Selected</span><span><i className="legend-finding">+</i> Finding recorded</span></div>
  </div>;
}

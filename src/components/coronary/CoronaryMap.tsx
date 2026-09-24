import { useState } from "react";
import { coronarySegments, type CoronarySegmentDefinition } from "../../config/coronarySegments";
import { CoronarySegment } from "./CoronarySegment";
import coronaryImage from "../../../coronary-map.jpg";

interface Props { selectedId: number | null; findingSegmentIds: ReadonlySet<number>; onSelect(id: number): void; }
export function CoronaryMap({ selectedId, findingSegmentIds, onSelect }: Props) {
  const [hovered, setHovered] = useState<CoronarySegmentDefinition | null>(null);
  return <div className="map-wrap">
    <div className="map-status" aria-live="polite">{hovered ? `${hovered.id} — ${hovered.name}` : selectedId ? "Select another vessel or edit the finding below" : "Select a vessel to record a finding"}</div>
    {/* Interactive SVG derived from client-provided coronary map reference. Final coronary segment boundaries remain subject to clinical validation. */}
    <svg className="coronary-map" viewBox="55 0 1170 900" role="group" aria-label="Interactive coronary artery map">
      <image href={coronaryImage} x="0" y="0" width="1280" height="922" preserveAspectRatio="xMidYMid meet" aria-hidden="true" pointerEvents="none" />
      {coronarySegments.map((segment) => <CoronarySegment key={segment.id} segment={segment} selected={selectedId === segment.id} hasFinding={findingSegmentIds.has(segment.id)} onSelect={onSelect} onHover={setHovered} />)}
    </svg>
    <div className="map-legend"><span><i className="legend-selected" /> Selected vessel</span><span><i className="legend-finding">+</i> Finding recorded</span></div>
  </div>;
}

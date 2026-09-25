import { useState } from "react";
import { coronarySegments, type CoronarySegmentDefinition } from "../../config/coronarySegments";
import { CoronarySegment, type ScreenPoint } from "./CoronarySegment";
import coronaryImage from "../../../coronary-map.jpg";

interface Props {
  selectedId: number | null;
  findingSegmentIds: ReadonlySet<number>;
  onSelect(id: number, point: ScreenPoint): void;
}

export function CoronaryMap({ selectedId, findingSegmentIds, onSelect }: Props) {
  const [hovered, setHovered] = useState<{ segment: CoronarySegmentDefinition; point: ScreenPoint } | null>(null);
  const hover = (segment: CoronarySegmentDefinition | null, point?: ScreenPoint) => {
    setHovered(segment && point ? { segment, point } : null);
  };
  const select = (id: number, point: ScreenPoint) => {
    setHovered(null);
    onSelect(id, point);
  };

  return <div className="map-wrap">
    <div className="map-toolbar">
      <span>Coronary map</span>
      <span>Hover to identify · Click a vessel to record</span>
    </div>
    {/* Interactive SVG derived from client-provided coronary map reference. Final coronary segment boundaries remain subject to clinical validation. */}
    <svg className="coronary-map" viewBox="0 0 1280 922" role="group" aria-label="Interactive coronary artery map">
      <image href={coronaryImage} x="0" y="0" width="1280" height="922" preserveAspectRatio="xMidYMid meet" aria-hidden="true" pointerEvents="none" />
      {coronarySegments.map((segment) => <CoronarySegment
        key={segment.id}
        segment={segment}
        selected={selectedId === segment.id}
        hasFinding={findingSegmentIds.has(segment.id)}
        onSelect={select}
        onHover={hover}
      />)}
    </svg>
    {hovered && <div className="map-tooltip" role="status" style={{ left: hovered.point.x + 12, top: hovered.point.y - 42 }}>
      {hovered.segment.name}
    </div>}
    <div className="map-legend"><span><i className="legend-available" /> Selectable vessel</span><span><i className="legend-selected" /> Selected</span><span><i className="legend-finding">✓</i> Finding saved</span></div>
  </div>;
}

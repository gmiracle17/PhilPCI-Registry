import { useRef, useState } from "react";
import { coronarySegments, type CoronarySegmentDefinition } from "../../config/coronarySegments";
import { CoronarySegment, type ScreenPoint } from "./CoronarySegment";
import coronaryImage from "../../../coronary-map.jpg";

interface Props {
  selectedId: number | null;
  findingSegmentIds: ReadonlySet<number>;
  onSelect(id: number, point: ScreenPoint): void;
}

export function CoronaryMap({ selectedId, findingSegmentIds, onSelect }: Props) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [hovered, setHovered] = useState<{ segment: CoronarySegmentDefinition; point: ScreenPoint } | null>(null);
  const hover = (segment: CoronarySegmentDefinition | null, point?: ScreenPoint) => {
    setHovered(segment && point ? { segment, point } : null);
  };
  const select = (id: number, point: ScreenPoint) => {
    setHovered(null);
    onSelect(id, point);
  };
  const selectFromList = (id: number) => {
    const segment = coronarySegments.find((item) => item.id === id);
    const bounds = svgRef.current?.getBoundingClientRect();
    if (!segment || !bounds) return;
    select(id, { x: bounds.left + segment.marker[0] / 1280 * bounds.width, y: bounds.top + segment.marker[1] / 922 * bounds.height });
  };

  return <div className="map-wrap">
    <div className="map-toolbar">
      <div className="map-heading"><h2>Coronary anatomy</h2><span aria-label="Interactive map information" title="Select a vessel line or use the segment list">ⓘ</span></div>
      <label className="segment-picker-label">
        <select aria-label="Find a coronary segment" value={selectedId ?? ""} onChange={(event) => selectFromList(Number(event.target.value))}>
          <option value="">All segments</option>
          {coronarySegments.map((segment) => <option key={segment.id} value={segment.id}>{segment.name}</option>)}
        </select>
      </label>
    </div>
    {/* Interactive SVG derived from client-provided coronary map reference. Final coronary segment boundaries remain subject to clinical validation. */}
    <svg ref={svgRef} className="coronary-map" viewBox="0 0 1280 922" role="group" aria-label="Interactive coronary artery map">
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
    <div className="map-legend"><span><i className="legend-available" /> Available <small>Click to record</small></span><span><i className="legend-finding" /> Has finding <small>Click to view or edit</small></span><span><i className="legend-selected" /> Selected <small>Segment selected</small></span></div>
  </div>;
}

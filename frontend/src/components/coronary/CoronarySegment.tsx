import type { KeyboardEvent, MouseEvent } from "react";
import type { CoronarySegmentDefinition } from "../../config/coronarySegments";

export interface ScreenPoint { x: number; y: number }

interface Props {
  segment: CoronarySegmentDefinition;
  selected: boolean;
  hasFinding: boolean;
  onSelect(id: number, point: ScreenPoint): void;
  onHover(segment: CoronarySegmentDefinition | null, point?: ScreenPoint): void;
}

function markerPoint(element: SVGGElement, segment: CoronarySegmentDefinition): ScreenPoint {
  const bounds = element.ownerSVGElement?.getBoundingClientRect();
  if (!bounds) return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
  return {
    x: bounds.left + (segment.marker[0] / 1280) * bounds.width,
    y: bounds.top + (segment.marker[1] / 922) * bounds.height,
  };
}

export function CoronarySegment({ segment, selected, hasFinding, onSelect, onHover }: Props) {
  const selectWithMouse = (event: MouseEvent<SVGGElement>) => {
    const point = event.clientX || event.clientY
      ? { x: event.clientX, y: event.clientY }
      : markerPoint(event.currentTarget, segment);
    onSelect(segment.id, point);
  };
  const selectWithKeyboard = (event: KeyboardEvent<SVGGElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onSelect(segment.id, markerPoint(event.currentTarget, segment));
    }
  };

  return <g
    className={`segment${selected ? " is-selected" : ""}${hasFinding ? " has-finding" : ""}`}
    role="button"
    tabIndex={0}
    aria-expanded={selected}
    aria-controls="finding-popover"
    aria-label={`${segment.id} — ${segment.name}${hasFinding ? ", finding recorded" : ""}`}
    onMouseEnter={(event) => onHover(segment, { x: event.clientX, y: event.clientY })}
    onMouseMove={(event) => onHover(segment, { x: event.clientX, y: event.clientY })}
    onMouseLeave={() => onHover(null)}
    onFocus={(event) => onHover(segment, markerPoint(event.currentTarget, segment))}
    onBlur={() => onHover(null)}
    onClick={selectWithMouse}
    onKeyDown={selectWithKeyboard}
  >
    <path className="segment-hit" d={segment.path} />
    <path id={segment.svgPathId} className="segment-line" d={segment.path} />
    {hasFinding && <g className="finding-marker" transform={`translate(${segment.marker[0]} ${segment.marker[1]})`} aria-hidden="true">
      <circle r="14" />
      <path d="m-6 0 4 4 8-9" />
    </g>}
  </g>;
}

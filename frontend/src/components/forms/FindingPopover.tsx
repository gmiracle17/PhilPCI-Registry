import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { CoronarySegmentDefinition } from "../../config/coronarySegments";
import type { ScreenPoint } from "../coronary/CoronarySegment";
import type { CoronaryFinding, FindingDraft } from "../../models/finding";
import { FindingForm } from "./FindingForm";

interface Props {
  segment: CoronarySegmentDefinition;
  anchor: ScreenPoint;
  finding?: CoronaryFinding;
  saving: boolean;
  onClose(): void;
  onDirtyChange?(dirty: boolean): void;
  onSave(draft: FindingDraft): Promise<void>;
  onDelete?(): Promise<void>;
}

export function FindingPopover({ segment, anchor, finding, saving, onClose, onSave, onDelete, onDirtyChange }: Props) {
  const popoverRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<{ left: number; top: number } | null>(null);

  useLayoutEffect(() => {
    const element = popoverRef.current;
    if (!element) return;
    const place = () => {
      const margin = 16;
      const gap = 14;
      const width = element.offsetWidth || 348;
      const height = element.offsetHeight || 460;
      const fitsLeft = anchor.x - gap - width >= margin;
      const fitsRight = anchor.x + gap + width <= window.innerWidth - margin;
      const preferLeft = segment.marker[0] >= 400;
      const placeLeft = fitsLeft && (preferLeft || !fitsRight);
      const proposedLeft = placeLeft ? anchor.x - width - gap : anchor.x + gap;
      const left = Math.max(margin, Math.min(proposedLeft, window.innerWidth - width - margin));
      const proposedTop = anchor.y - 36;
      const top = Math.max(68, Math.min(proposedTop, window.innerHeight - height - margin));
      setPosition((current) => current?.left === left && current.top === top ? current : { left, top });
    };
    place();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(place);
    observer?.observe(element);
    window.addEventListener("resize", place);
    return () => { observer?.disconnect(); window.removeEventListener("resize", place); };
  }, [anchor, segment.marker]);

  useEffect(() => {
    popoverRef.current?.querySelector<HTMLSelectElement>("select")?.focus({ preventScroll: true });
  }, [segment.id]);

  return <div
    id="finding-popover"
    ref={popoverRef}
    className="finding-popover"
    role="dialog"
    aria-label={`${segment.name} finding editor`}
    style={position ? { left: position.left, top: position.top } : { visibility: "hidden" }}
  >
    <div className="popover-header">
      <div><span>{finding ? "Saved finding" : "New finding"}</span><strong>{segment.name}</strong></div>
      <button type="button" className="popover-close" aria-label="Close findings" onClick={onClose}>×</button>
    </div>
    <FindingForm segment={segment} finding={finding} saving={saving} onSave={onSave} onDelete={onDelete} onDirtyChange={onDirtyChange} />
  </div>;
}

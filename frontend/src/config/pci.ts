import type { InterventionKind, SegmentCode } from "../models/pci";

export const SEGMENT_LABELS: Record<SegmentCode, string> = {
  LMS: "Left Main",
  LAD: "Left Anterior Descending",
  D1: "Major Diagonal 1",
  D2: "Major Diagonal 2",
  LCX: "Left Circumflex",
  OM1: "Major Obtuse Marginal 1",
  OM2: "Major Obtuse Marginal 2",
  RCA: "Right Coronary Artery",
  PLA: "Posterolateral Artery",
  PDA: "Posterior Descending Artery",
};

export const KIND_LABELS: Record<InterventionKind, string> = {
  SCB: "Semi-compliant balloon",
  NCB: "Non-compliant balloon",
  DES: "Drug-eluting stent",
  DEB: "Drug-eluting balloon",
};
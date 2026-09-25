export type ArteryGroup = "LM" | "LAD" | "LCX" | "RCA";
export interface CoronarySegmentDefinition {
  id: number; code: string; name: string; shortName: string; arteryGroup: ArteryGroup;
  svgPathId: string; path: string; marker: [number, number];
}

export const coronarySegments: readonly CoronarySegmentDefinition[] = [
  { id: 1, code: "LM", name: "Left Main", shortName: "Left Main", arteryGroup: "LM", svgPathId: "left-main", path: "M442 165 C494 162 536 173 566 191", marker: [500, 170] },
  { id: 2, code: "pLAD", name: "Proximal LAD", shortName: "Prox LAD", arteryGroup: "LAD", svgPathId: "proximal-lad", path: "M565 190 C557 217 545 243 548 276 C552 304 565 324 584 339", marker: [550, 275] },
  { id: 3, code: "mLAD", name: "Mid LAD", shortName: "Mid LAD", arteryGroup: "LAD", svgPathId: "mid-lad", path: "M584 339 C610 354 607 389 634 414 C654 436 685 448 705 469", marker: [641, 420] },
  { id: 4, code: "dLAD", name: "Distal LAD", shortName: "Distal LAD", arteryGroup: "LAD", svgPathId: "distal-lad", path: "M705 469 C713 493 723 506 759 519", marker: [731, 505] },
  { id: 5, code: "pLCX", name: "Proximal LCX", shortName: "Prox LCX", arteryGroup: "LCX", svgPathId: "proximal-lcx", path: "M566 191 C606 211 639 229 678 217 C724 213 765 210 810 212", marker: [715, 215] },
  { id: 6, code: "dLCX", name: "Distal LCX", shortName: "Distal LCX", arteryGroup: "LCX", svgPathId: "distal-lcx", path: "M810 217 C851 217 887 228 919 243 C944 254 963 260 978 259", marker: [905, 235] },
  { id: 7, code: "pRCA", name: "Proximal RCA", shortName: "Prox RCA", arteryGroup: "RCA", svgPathId: "proximal-rca", path: "M266 273 C238 308 199 354 160 403 C141 429 121 454 117 484", marker: [182, 378] },
  { id: 8, code: "mRCA", name: "Mid RCA", shortName: "Mid RCA", arteryGroup: "RCA", svgPathId: "mid-rca", path: "M117 484 C110 542 142 599 197 645 C239 677 278 693 315 702", marker: [165, 602] },
  { id: 9, code: "dRCA", name: "Distal RCA", shortName: "Distal RCA", arteryGroup: "RCA", svgPathId: "distal-rca", path: "M315 702 C374 700 439 689 501 676 C540 670 559 655 576 655", marker: [464, 684] },
  { id: 10, code: "PLB", name: "Posterolateral Branch / PLB", shortName: "PLB", arteryGroup: "RCA", svgPathId: "plb", path: "M576 655 C594 653 614 655 629 662", marker: [610, 657] },
  { id: 11, code: "PDA", name: "Posterior Descending Artery / PDA", shortName: "PDA", arteryGroup: "RCA", svgPathId: "pda", path: "M376 707 C414 738 445 758 477 766 C518 769 545 760 557 731 C566 710 581 709 591 709", marker: [488, 764] },
] as const;

export const getSegment = (id: number) => coronarySegments.find((segment) => segment.id === id);

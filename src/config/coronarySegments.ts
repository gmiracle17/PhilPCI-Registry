export type ArteryGroup = "LM" | "LAD" | "LCX" | "RCA";
export interface CoronarySegmentDefinition {
  id: number; code: string; name: string; shortName: string; arteryGroup: ArteryGroup;
  svgPathId: string; path: string; marker: [number, number]; label: [number, number];
}

export const coronarySegments: readonly CoronarySegmentDefinition[] = [
  { id: 1, code: "LM", name: "Left Main", shortName: "Left Main", arteryGroup: "LM", svgPathId: "left-main", path: "M444 147 C492 144 531 157 567 190", marker: [503, 154], label: [492, 94] },
  { id: 2, code: "pLAD", name: "Proximal LAD", shortName: "Prox LAD", arteryGroup: "LAD", svgPathId: "proximal-lad", path: "M566 194 C559 225 546 245 544 270 C545 304 558 328 584 344", marker: [550, 275], label: [370, 292] },
  { id: 3, code: "mLAD", name: "Mid LAD", shortName: "Mid LAD", arteryGroup: "LAD", svgPathId: "mid-lad", path: "M584 344 C610 367 607 391 633 418 C654 441 687 451 703 471", marker: [641, 422], label: [720, 405] },
  { id: 4, code: "dLAD", name: "Distal LAD", shortName: "Distal LAD", arteryGroup: "LAD", svgPathId: "distal-lad", path: "M703 471 C714 497 722 504 760 519", marker: [731, 505], label: [785, 525] },
  { id: 5, code: "pLCX", name: "Proximal LCX", shortName: "Prox LCX", arteryGroup: "LCX", svgPathId: "proximal-lcx", path: "M567 190 C606 211 638 231 678 217 C724 213 765 210 809 212", marker: [713, 215], label: [650, 160] },
  { id: 6, code: "dLCX", name: "Distal LCX", shortName: "Distal LCX", arteryGroup: "LCX", svgPathId: "distal-lcx", path: "M809 212 C852 214 886 223 923 241 C944 250 962 256 978 258", marker: [905, 230], label: [884, 160] },
  { id: 7, code: "pRCA", name: "Proximal RCA", shortName: "Prox RCA", arteryGroup: "RCA", svgPathId: "proximal-rca", path: "M266 274 C241 313 198 357 160 406 C143 429 131 452 128 478", marker: [182, 378], label: [30, 350] },
  { id: 8, code: "mRCA", name: "Mid RCA", shortName: "Mid RCA", arteryGroup: "RCA", svgPathId: "mid-rca", path: "M128 478 C112 550 148 602 200 646 C237 678 273 695 315 703", marker: [166, 602], label: [26, 560] },
  { id: 9, code: "dRCA", name: "Distal RCA", shortName: "Distal RCA", arteryGroup: "RCA", svgPathId: "distal-rca", path: "M315 703 C375 705 438 687 503 676 C543 670 558 660 576 656", marker: [464, 684], label: [315, 618] },
  { id: 10, code: "PLB", name: "Posterolateral Branch / PLB", shortName: "PLB", arteryGroup: "RCA", svgPathId: "plb", path: "M576 656 C598 653 612 660 629 663", marker: [614, 657], label: [662, 612] },
  { id: 11, code: "PDA", name: "Posterior Descending Artery / PDA", shortName: "PDA", arteryGroup: "RCA", svgPathId: "pda", path: "M374 707 C408 737 448 764 481 767 C520 765 544 759 558 730 C568 713 579 711 591 709", marker: [488, 764], label: [331, 802] },
] as const;

export const getSegment = (id: number) => coronarySegments.find((segment) => segment.id === id);

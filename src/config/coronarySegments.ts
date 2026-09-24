export type ArteryGroup = "LM" | "LAD" | "LCX" | "RCA";
export interface CoronarySegmentDefinition {
  id: number; code: string; name: string; shortName: string; arteryGroup: ArteryGroup;
  svgPathId: string; path: string; marker: [number, number];
}

export const coronarySegments: readonly CoronarySegmentDefinition[] = [
  { id: 1, code: "LM", name: "Left Main", shortName: "Left Main", arteryGroup: "LM", svgPathId: "left-main", path: "M570 190 C610 195 650 205 690 215", marker: [625, 202] },
  { id: 2, code: "pLAD", name: "Proximal LAD", shortName: "Prox LAD", arteryGroup: "LAD", svgPathId: "proximal-lad", path: "M690 215 C735 250 760 285 780 330", marker: [742, 270] },
  { id: 3, code: "mLAD", name: "Mid LAD", shortName: "Mid LAD", arteryGroup: "LAD", svgPathId: "mid-lad", path: "M780 330 C810 385 840 445 855 510", marker: [818, 416] },
  { id: 4, code: "dLAD", name: "Distal LAD", shortName: "Distal LAD", arteryGroup: "LAD", svgPathId: "distal-lad", path: "M855 510 C880 600 875 700 820 815", marker: [872, 655] },
  { id: 5, code: "pLCX", name: "Proximal LCX", shortName: "Prox LCX", arteryGroup: "LCX", svgPathId: "proximal-lcx", path: "M690 215 C760 205 825 205 885 225", marker: [790, 211] },
  { id: 6, code: "dLCX", name: "Distal LCX", shortName: "Distal LCX", arteryGroup: "LCX", svgPathId: "distal-lcx", path: "M885 225 C960 250 1015 285 1075 315", marker: [970, 262] },
  { id: 7, code: "pRCA", name: "Proximal RCA", shortName: "Prox RCA", arteryGroup: "RCA", svgPathId: "proximal-rca", path: "M260 275 C220 330 175 385 145 445", marker: [205, 345] },
  { id: 8, code: "mRCA", name: "Mid RCA", shortName: "Mid RCA", arteryGroup: "RCA", svgPathId: "mid-rca", path: "M145 445 C115 520 155 610 245 670", marker: [150, 550] },
  { id: 9, code: "dRCA", name: "Distal RCA", shortName: "Distal RCA", arteryGroup: "RCA", svgPathId: "distal-rca", path: "M245 670 C335 730 450 735 555 690", marker: [400, 720] },
  { id: 10, code: "PLB", name: "Posterolateral Branch / PLB", shortName: "PLB", arteryGroup: "RCA", svgPathId: "plb", path: "M555 690 C610 710 650 745 705 765", marker: [645, 735] },
  { id: 11, code: "PDA", name: "Posterior Descending Artery / PDA", shortName: "PDA", arteryGroup: "RCA", svgPathId: "pda", path: "M555 690 C555 745 535 795 500 835", marker: [545, 770] },
] as const;

export const getSegment = (id: number) => coronarySegments.find((segment) => segment.id === id);

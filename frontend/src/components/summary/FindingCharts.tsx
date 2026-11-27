import { useId } from "react";
import { CHART_COLORS } from "../../utils/chartColors";
import "../../styles/finding-charts.css";
import type { CoronaryFinding } from "../../models/finding";

interface Slice { label: string; value: number; color: string }
interface Props { findings: CoronaryFinding[]; totalSegments: number; title?: string; compact?: boolean; showEmpty?: boolean; scope?: string }

const BLUE = CHART_COLORS.navy;
const TEAL = CHART_COLORS.teal;
const AMBER = CHART_COLORS.gold;
const RUST = CHART_COLORS.terracotta;
const GREY = CHART_COLORS.muted;

type Category = [key: string, label: string, color: string];

function buildCharts(findings: CoronaryFinding[], totalSegments: number): { title: string; slices: Slice[] }[] {
  const tally = (categories: Category[], pick: (finding: CoronaryFinding) => string): Slice[] =>
    categories.map(([key, label, color]) => ({ label, color, value: findings.filter((finding) => pick(finding) === key).length }));
  const withFindings = new Set(findings.map((finding) => `${finding.patientId ?? "unassigned"}:${finding.segmentId}`)).size;
  const done = findings.filter((finding) => finding.intervention.performed);
  const performed = done.length;
  const devices: Category[] = [["semi-compliant-balloon", "Semi-compliant balloon", BLUE], ["non-compliant-balloon", "Non-compliant balloon", "#6679a6"], ["drug-eluting-balloon", "Drug-eluting balloon", "#368479"], ["balloon", "Balloon", BLUE], ["drug-eluting-stent", "Drug-eluting stent", TEAL], ["bare-metal-stent", "Bare-metal stent", AMBER], ["other", "Other", RUST]];
  const known = new Set(devices.map(([key]) => key));
  return [
    { title: "Lesion type", slices: tally([["A", "Type A", BLUE], ["B1", "Type B1", TEAL], ["B2", "Type B2", AMBER], ["C", "Type C", RUST]], (f) => f.lesionType) },
    { title: "Calcification", slices: tally([["none", "None", GREY], ["mild", "Mild", TEAL], ["moderate", "Moderate", AMBER], ["severe", "Severe", RUST]], (f) => f.calcification) },
    { title: "Intervention", slices: [{ label: "Performed", value: performed, color: BLUE }, { label: "Not performed", value: findings.length - performed, color: GREY }] },
    {
      title: "Device used",
      slices: [
        ...devices.map(([key, label, color]) => ({ label, color, value: done.filter((f) => f.intervention.deviceType === key).length })),
        { label: "Not specified", color: GREY, value: done.filter((f) => !f.intervention.deviceType || !known.has(f.intervention.deviceType)).length },
      ],
    },
    { title: "Segments documented", slices: [{ label: "With findings", value: withFindings, color: BLUE }, { label: "Without findings", value: Math.max(0, totalSegments - withFindings), color: GREY }] },
  ];
}

/** Wedge from `start` to `end` radians, measured clockwise from 12 o'clock. */
function wedge(start: number, end: number): string {
  const point = (angle: number) => `${(50 + 48 * Math.sin(angle)).toFixed(3)},${(50 - 48 * Math.cos(angle)).toFixed(3)}`;
  return `M50,50 L${point(start)} A48,48 0 ${end - start > Math.PI ? 1 : 0} 1 ${point(end)} Z`;
}

function Pie({ title, slices }: { title: string; slices: Slice[] }) {
  const shown = slices.filter((slice) => slice.value > 0);
  const total = shown.reduce((sum, slice) => sum + slice.value, 0);
  if (total === 0) return <figure className="fc-chart"><figcaption>{title}</figcaption><div className="fc-empty-ring" aria-hidden="true"/><p className="fc-empty">No findings recorded</p></figure>;

  let angle = 0;
  const paths = shown.map((slice) => {
    const start = angle;
    angle += (slice.value / total) * 2 * Math.PI;
    return <path key={slice.label} d={wedge(start, angle)} fill={slice.color} stroke="#fff" strokeWidth="1"/>;
  });
  return <figure className="fc-chart">
    <figcaption>{title}</figcaption>
    <svg viewBox="0 0 100 100" role="img" aria-label={`${title}: ${shown.map((slice) => `${slice.label} ${slice.value}`).join(", ")}`}>
      {shown.length === 1 ? <circle cx="50" cy="50" r="48" fill={shown[0].color}/> : paths}<circle cx="50" cy="50" r="30" fill="#fff"/><text x="50" y="50" textAnchor="middle" dominantBaseline="central" fill="#193754" fontSize="18" fontWeight="700">{total}</text>
    </svg>
    <ul className="fc-legend">
      {shown.map((slice) => <li key={slice.label}>
        <span className="fc-dot" style={{ background: slice.color }} aria-hidden="true"/>{slice.label}
        <strong>{slice.value} ({Math.round((slice.value / total) * 100)}%)</strong>
      </li>)}
    </ul>
  </figure>;
}

export function FindingCharts({ findings, totalSegments, title = "Findings overview", compact = false, showEmpty = false, scope }: Props) {
  const titleId = useId();
  if (findings.length === 0 && !showEmpty) return null;
  const charts = buildCharts(findings, totalSegments);
  return <section className="content-card fc-card" aria-labelledby={titleId}>
    <div className="card-heading"><div><h2 id={titleId}>{title}</h2><p className="section-description">{scope ?? (compact ? "Across all registered patients" : "All findings for the selected patient; segment filters apply to the table above.")}</p></div></div>
    <div className={`fc-grid${compact ? " fc-compact" : ""}`}>{(compact ? charts.slice(0, 3) : charts).map((chart) => <Pie key={chart.title} {...chart}/>)}</div>
  </section>;
}

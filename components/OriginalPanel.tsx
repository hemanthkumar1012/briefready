import type { Point } from "@/lib/types";
import { Alert, Card } from "./ui";

interface OriginalPanelProps {
  request: string;
  points: Point[];
  notices: string[];
  onPoint: (id: string) => void;
}
export interface HighlightSpan {
  start: number;
  end: number;
  points: Point[];
}
export function getHighlightSpans(request: string, points: Point[]): HighlightSpan[] {
  const spans = points
    .filter(
      (point) =>
        point.verified &&
        point.span &&
        point.span[0] >= 0 &&
        point.span[1] > point.span[0] &&
        point.span[1] <= request.length,
    )
    .sort((a, b) => a.span![0] - b.span![0] || a.span![1] - b.span![1]);
  const merged: HighlightSpan[] = [];
  for (const point of spans) {
    const [start, end] = point.span!;
    const last = merged[merged.length - 1];
    if (last && start < last.end) {
      last.end = Math.max(last.end, end);
      last.points.push(point);
    } else merged.push({ start, end, points: [point] });
  }
  return merged;
}
/** Shows original request evidence and lets reviewers jump to matching point cards. */
export default function OriginalPanel({ request, points, notices, onPoint }: OriginalPanelProps) {
  const spans = getHighlightSpans(request, points);
  let cursor = 0;
  const content = spans.flatMap((span) => {
    const before = request.slice(cursor, span.start);
    // This local cursor builds non-overlapping text fragments for the current render only.
    // eslint-disable-next-line react-hooks/immutability
    cursor = span.end;
    return [
      before,
      <button
        type="button"
        key={span.points.map((point) => point.id).join("-")}
        onClick={() => onPoint(span.points[0].id)}
        aria-label={`View ${span.points[0].label} point for “${request.slice(span.start, span.end)}”`}
        className={`evidence-highlight ${
          span.points.some((point) => point.label === "unclear")
            ? "evidence-highlight--unclear"
            : span.points.some((point) => point.label === "missing")
              ? "evidence-highlight--missing"
              : "evidence-highlight--confirmed"
        }`}
      >
        {request.slice(span.start, span.end)}
      </button>,
    ];
  });
  content.push(request.slice(cursor));
  return (
    <Card className="section-card" id="original-request" aria-labelledby="original-title">
      <h2 className="section-title" id="original-title">
        Original request
      </h2>
      <p className="section-subtitle">Every highlight links to its evidence card.</p>
      <p className="request-evidence">{content}</p>
      <div className="legend" aria-label="Highlight legend">
        <span>
          <i className="legend-mark evidence-highlight--confirmed" /> Confirmed
        </span>
        <span>
          <i className="legend-mark evidence-highlight--unclear" /> Unclear
        </span>
      </div>
      <div className="notice-stack">
        {notices.map((notice) => (
          <Alert key={notice}>{notice}</Alert>
        ))}
      </div>
    </Card>
  );
}

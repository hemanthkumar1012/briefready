import type { Point } from "@/lib/types";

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
        key={span.points.map((point) => point.id).join("-")}
        onClick={() => onPoint(span.points[0].id)}
        className={
          span.points.some((point) => point.label === "unclear")
            ? "bg-amber-100 underline decoration-amber-600"
            : "bg-green-100 underline decoration-green-600"
        }
      >
        {request.slice(span.start, span.end)}
      </button>,
    ];
  });
  content.push(request.slice(cursor));
  return (
    <aside className="card p-5">
      <h2 className="text-xl font-bold">Original request</h2>
      <p className="mt-4 whitespace-pre-wrap leading-7">{content}</p>
      <p className="mt-4 text-sm">
        Legend: <span className="bg-green-100">Confirmed</span>{" "}
        <span className="bg-amber-100">Unclear</span>
      </p>
      <div className="mt-4 text-sm">
        {notices.map((notice) => (
          <p key={notice}>ℹ {notice}</p>
        ))}
      </div>
    </aside>
  );
}

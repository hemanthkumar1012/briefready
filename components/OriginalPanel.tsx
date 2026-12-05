import type { Point } from "@/lib/types";

interface OriginalPanelProps {
  request: string;
  points: Point[];
  notices: string[];
  onPoint: (id: string) => void;
}
/** Shows original request evidence and lets reviewers jump to matching point cards. */
export default function OriginalPanel({ request, points, notices, onPoint }: OriginalPanelProps) {
  const spans = points
    .filter((point) => point.verified && point.span)
    .sort((a, b) => a.span![0] - b.span![0]);
  let cursor = 0;
  const content = spans.flatMap((point) => {
    const [start, end] = point.span!;
    if (start < cursor) return [];
    const before = request.slice(cursor, start);
    // This local cursor builds non-overlapping text fragments for the current render only.
    // eslint-disable-next-line react-hooks/immutability
    cursor = end;
    return [
      before,
      <button
        key={point.id}
        onClick={() => onPoint(point.id)}
        className={
          point.label === "confirmed"
            ? "bg-green-100 underline decoration-green-600"
            : "bg-amber-100 underline decoration-amber-600"
        }
      >
        {request.slice(start, end)}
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

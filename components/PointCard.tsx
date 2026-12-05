import type { Label, Point } from "@/lib/types";
import LabelChip from "./LabelChip";
interface PointCardProps {
  point: Point;
  onChange: (point: Point) => void;
  onDelete: () => void;
  onEvidence: () => void;
}
/** Renders one editable finding and preserves its evidence status. */
export default function PointCard({ point, onChange, onDelete, onEvidence }: PointCardProps) {
  return (
    <article id={"point-" + point.id} className="mb-2 rounded border p-3">
      <div className="flex justify-between gap-2">
        <div>
          <LabelChip label={point.label} />
          <span className="ml-2 rounded bg-slate-100 px-2 text-xs">{point.category}</span>
        </div>
        <button aria-label="Delete point" onClick={onDelete}>
          ×
        </button>
      </div>
      <input
        className="mt-2 w-full font-semibold"
        aria-label="Point summary"
        value={point.summary}
        onChange={(event) => onChange({ ...point, summary: event.target.value, source: "user" })}
      />
      <select
        value={point.label}
        onChange={(event) =>
          onChange({ ...point, label: event.target.value as Label, source: "user", verified: true })
        }
      >
        <option value="confirmed">Confirmed</option>
        <option value="unclear">Unclear</option>
        <option value="missing">Missing</option>
      </select>
      {point.quote && (
        <button className="block text-left text-sm italic" onClick={onEvidence}>
          “{point.quote}” {point.verified && "✓ quote verified"}
        </button>
      )}
      {point.reason && <p className="text-sm">{point.reason}</p>}
      {point.question && <p className="text-sm text-slate-600">{point.question}</p>}
      {point.source === "user" && <small>Added by you</small>}
    </article>
  );
}

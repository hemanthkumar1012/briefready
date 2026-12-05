import type { Point } from "@/lib/types";
import PointCard from "./PointCard";
import LabelChip from "./LabelChip";
interface ReviewPanelProps {
  points: Point[];
  needsReview: Point[];
  onChange: (point: Point) => void;
  onDelete: (id: string) => void;
  onAdd: () => void;
  onEvidence: (id: string) => void;
}
/** Groups review findings by confidence while keeping unsafe AI suggestions separate. */
export default function ReviewPanel({
  points,
  needsReview,
  onChange,
  onDelete,
  onAdd,
  onEvidence,
}: ReviewPanelProps) {
  return (
    <div>
      {(["confirmed", "unclear", "missing"] as const).map((label) => (
        <section key={label}>
          <h3 className="mb-2 font-bold">
            <LabelChip label={label} /> ({points.filter((point) => point.label === label).length})
          </h3>
          {points
            .filter((point) => point.label === label)
            .map((point) => (
              <PointCard
                key={point.id}
                point={point}
                onChange={onChange}
                onDelete={() => onDelete(point.id)}
                onEvidence={() => onEvidence(point.id)}
              />
            ))}
        </section>
      ))}
      <details>
        <summary>! Needs your review ({needsReview.length})</summary>
        <p>
          The AI suggested these, but their quotes were not found in the request, so they are not
          used in the brief.
        </p>
      </details>
      <button className="rounded border px-3 py-2" onClick={onAdd}>
        + Add point
      </button>
    </div>
  );
}

"use client";

import { useState } from "react";
import type { Label, Point } from "@/lib/types";
import LabelChip from "./LabelChip";
import { Button, Card } from "./ui";

interface PointCardProps {
  point: Point;
  onChange: (point: Point) => void;
  onDelete: () => void;
  onEvidence: () => void;
  flash?: boolean;
}

/** Renders an editable evidence point without weakening its quote checks. */
export default function PointCard({
  point,
  onChange,
  onDelete,
  onEvidence,
  flash = false,
}: PointCardProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(point.summary);

  const save = () => {
    onChange({ ...point, summary: draft.trim() || point.summary, source: "user" });
    setEditing(false);
  };
  const cancel = () => {
    setDraft(point.summary);
    setEditing(false);
  };

  return (
    <Card
      id={`point-${point.id}`}
      className={`point-card${flash ? " point-card-flash" : ""}`}
      aria-label={`${point.label} point: ${point.summary}`}
    >
      <div className="review-heading">
        <div className="point-meta">
          <LabelChip label={point.label} />
          <span className="category-tag">{point.category}</span>
        </div>
        <div className="point-actions">
          {point.quote && (
            <button
              type="button"
              className="icon-button"
              aria-label="View quoted evidence"
              onClick={onEvidence}
            >
              ↗
            </button>
          )}
          <button
            type="button"
            className="icon-button"
            aria-label="Delete point"
            onClick={onDelete}
          >
            ×
          </button>
        </div>
      </div>

      {editing ? (
        <div className="point-editor">
          <input
            autoFocus
            aria-label="Edit point summary"
            className="field-control"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                save();
              }
              if (event.key === "Escape") cancel();
            }}
          />
          <Button size="small" variant="primary" onClick={save}>
            Save
          </Button>
          <Button size="small" variant="ghost" onClick={cancel}>
            Cancel
          </Button>
        </div>
      ) : (
        <button
          type="button"
          className="point-title"
          onClick={() => {
            setDraft(point.summary);
            setEditing(true);
          }}
          aria-label={`Edit summary: ${point.summary}`}
        >
          {point.summary}
        </button>
      )}

      {point.quote && (
        <blockquote className="quote-block">
          “{point.quote}”{point.verified && <cite className="verified-tag">✓ Quote verified</cite>}
        </blockquote>
      )}
      {point.reason && <p className="point-reason">{point.reason}</p>}
      {point.question && <p className="point-question">Suggested question: {point.question}</p>}
      {point.source === "user" && (
        <span className="ui-badge ui-badge--blue">Added or edited by you</span>
      )}

      <div className="segmented" role="group" aria-label="Change point status">
        {(["confirmed", "unclear", "missing"] as const).map((label) => (
          <button
            key={label}
            type="button"
            className="segment-button"
            aria-pressed={point.label === label}
            onClick={() =>
              onChange({ ...point, label: label as Label, source: "user", verified: true })
            }
          >
            {label === "confirmed"
              ? "✓ Confirmed"
              : label === "unclear"
                ? "? Unclear"
                : "○ Missing"}
          </button>
        ))}
      </div>
    </Card>
  );
}

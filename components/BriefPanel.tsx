"use client";

import { useMemo, useState } from "react";
import { buildBrief, buildChecklist } from "@/lib/compose";
import { briefMarkdown, briefText } from "@/lib/format";
import type { Point } from "@/lib/types";
import { Button, Card, Chip } from "@/components/ui";

interface Props {
  points: Point[];
  overrides: Record<string, string>;
  onOverride: (key: string, value: string) => void;
  onReset: (key: string) => void;
  onCopy: (text: string) => void;
  createdAt: string;
}

/** Renders a print-friendly evidence-derived brief and its checklist. */
export default function BriefPanel({
  points,
  overrides,
  onOverride,
  onReset,
  onCopy,
  createdAt,
}: Props) {
  const fields = useMemo(() => buildBrief(points, overrides), [points, overrides]);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const checklist = buildChecklist(points);
  const date = new Date(createdAt).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

  return (
    <div className="tab-panel" id="panel-brief" role="tabpanel" aria-labelledby="tab-brief">
      <Card className="brief-document">
        <div className="document-top">
          <div>
            <h2 className="document-title">Draft brief</h2>
            <p className="document-date">Prepared {date} · Review before sending</p>
          </div>
          <span className="ui-badge ui-badge--grey">Draft</span>
        </div>

        {fields.map((field) => (
          <section className="field-row" key={field.key}>
            <div className="field-heading">
              <b>{field.label}</b>
              {field.edited && (
                <span className="field-heading">
                  <span className="ui-badge ui-badge--blue">Edited</span>
                  <Button size="small" variant="ghost" onClick={() => onReset(field.key)}>
                    Reset
                  </Button>
                </span>
              )}
            </div>
            {editing === field.key ? (
              <div className="point-editor">
                <textarea
                  autoFocus
                  className="field-control"
                  aria-label={`Edit ${field.label}`}
                  rows={2}
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Escape") setEditing(null);
                  }}
                />
                <Button
                  size="small"
                  variant="primary"
                  onClick={() => {
                    onOverride(field.key, draft);
                    setEditing(null);
                  }}
                >
                  Save
                </Button>
                <Button size="small" variant="ghost" onClick={() => setEditing(null)}>
                  Cancel
                </Button>
              </div>
            ) : (
              <button
                className="field-value"
                type="button"
                aria-label={`Edit ${field.label}: ${field.value || "To be confirmed"}`}
                onClick={() => {
                  setDraft(field.value || "");
                  setEditing(field.key);
                }}
              >
                {field.value || <Chip dashed>To be confirmed</Chip>}
              </button>
            )}
          </section>
        ))}

        <h3 className="checklist-title">Deliverables checklist</h3>
        {checklist.length === 0 ? (
          <p className="section-subtitle">Confirmed deliverables and features will appear here.</p>
        ) : (
          checklist.map((item) => (
            <label className="check-row" key={item.id}>
              <input
                type="checkbox"
                checked={checked.has(item.id)}
                onChange={() =>
                  setChecked((previous) => {
                    const next = new Set(previous);
                    if (next.has(item.id)) next.delete(item.id);
                    else next.add(item.id);
                    return next;
                  })
                }
              />
              <span>
                {item.text}
                {item.unclear && <span className="section-subtitle"> · To be confirmed</span>}
              </span>
            </label>
          ))
        )}

        <div className="brief-actions screen-only">
          <Button variant="primary" onClick={() => onCopy(briefText(fields))}>
            Copy brief
          </Button>
          <Button variant="secondary" onClick={() => onCopy(briefMarkdown(fields))}>
            Copy as Markdown
          </Button>
          <Button variant="ghost" onClick={() => window.print()}>
            Print
          </Button>
        </div>
      </Card>
    </div>
  );
}

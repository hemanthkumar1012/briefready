"use client";

import { useMemo, useState } from "react";
import { buildBrief, buildChecklist, readiness } from "@/lib/compose";
import { briefMarkdown, briefText } from "@/lib/format";
import type { Point } from "@/lib/types";

interface Props {
  points: Point[];
  overrides: Record<string, string>;
  onOverride: (key: string, value: string) => void;
  onReset: (key: string) => void;
  onCopy: (text: string) => void;
}

/** Renders an evidence-derived brief with deliberate user overrides. */
export default function BriefPanel({ points, overrides, onOverride, onReset, onCopy }: Props) {
  const fields = useMemo(() => buildBrief(points, overrides), [points, overrides]);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const score = readiness(points);

  return (
    <div>
      <p className="mb-3 font-semibold">
        {score.count} of {score.total} key decisions confirmed
      </p>
      <div className="mb-5 h-2 rounded bg-slate-200">
        <div
          className="h-2 rounded bg-blue-700"
          style={{ width: (score.count / score.total) * 100 + "%" }}
        />
      </div>
      {fields.map((field) => (
        <section className="mb-3" key={field.key}>
          <div className="flex justify-between">
            <b>{field.label}</b>
            {field.edited && <small>Edited</small>}
          </div>
          {editing === field.key ? (
            <div>
              <textarea
                className="mt-1 w-full rounded border p-2"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
              />
              <button
                className="mr-2 rounded bg-[#2B59C3] px-2 py-1 text-white"
                onClick={() => {
                  onOverride(field.key, draft);
                  setEditing(null);
                }}
              >
                Save
              </button>
              <button className="rounded border px-2 py-1" onClick={() => setEditing(null)}>
                Cancel
              </button>
            </div>
          ) : (
            <button
              className="mt-1 block w-full rounded border p-2 text-left"
              onClick={() => {
                setDraft(field.value || "");
                setEditing(field.key);
              }}
            >
              {field.value || (
                <span className="rounded border border-dashed px-2 py-1">To be confirmed</span>
              )}
            </button>
          )}
          {field.edited && (
            <button className="mt-1 text-sm underline" onClick={() => onReset(field.key)}>
              Reset
            </button>
          )}
        </section>
      ))}
      <h3 className="mt-5 font-bold">Deliverables checklist</h3>
      {buildChecklist(points).map((item) => (
        <label className="block" key={item.id}>
          <input
            type="checkbox"
            checked={checked.has(item.id)}
            onChange={() =>
              setChecked((previous) => {
                const next = new Set(previous);
                next.has(item.id) ? next.delete(item.id) : next.add(item.id);
                return next;
              })
            }
          />{" "}
          {item.text}
          {item.unclear && " (To be confirmed)"}
        </label>
      ))}
      <div className="mt-4 flex gap-2">
        <button
          className="rounded bg-[#2B59C3] px-3 py-2 text-white"
          onClick={() => onCopy(briefText(fields))}
        >
          Copy brief
        </button>
        <button className="rounded border px-3 py-2" onClick={() => onCopy(briefMarkdown(fields))}>
          Copy as Markdown
        </button>
      </div>
    </div>
  );
}

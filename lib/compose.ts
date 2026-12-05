import type { BriefField, Point, Question } from "./types";
import { decisions, decision } from "./checklist";
import { id } from "./types";
const fields = [
  ["client", "Client / context"],
  ["deliverable", "Deliverable"],
  ["pages", "Pages / screens"],
  ["features", "Key features"],
  ["content", "Content"],
  ["style", "Design / style"],
  ["deadline", "Deadline"],
  ["budget", "Budget"],
  ["approval", "Done when"],
  ["hosting", "Domain and hosting"],
  ["support", "Support"],
];
export function buildBrief(points: Point[], overrides: Record<string, string> = {}): BriefField[] {
  return fields.map(([key, label]) => {
    const ps = points.filter((p) => p.verified && p.label === "confirmed" && p.decisionId === key);
    const override = overrides[key];
    return {
      key,
      label,
      value: override ?? (ps.map((x) => x.summary).join("; ") || null),
      sourcePointIds: ps.map((x) => x.id),
      edited: override !== undefined,
    };
  });
}
export function buildChecklist(points: Point[]) {
  return points
    .filter(
      (p) =>
        p.verified &&
        ((p.label === "confirmed" && ["deliverable", "feature"].includes(p.category)) ||
          (p.label === "unclear" && p.category === "feature")),
    )
    .map((p) => ({ id: p.id, text: p.summary, done: false, unclear: p.label === "unclear" }));
}
export function buildQuestions(points: Point[]): Question[] {
  const seen = new Set<string>();
  return points
    .filter((p) => p.label !== "confirmed" && p.question)
    .map((p) => ({
      id: id(),
      text: p.question!,
      priority: (decision(p.decisionId)?.[4] ?? "medium") as Question["priority"],
      pointIds: [p.id],
    }))
    .filter((q) => {
      const k = q.text.replace(/'.*?'/g, "style");
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .sort(
      (a, b) =>
        ({ high: 0, medium: 1, low: 2 })[a.priority] - { high: 0, medium: 1, low: 2 }[b.priority],
    )
    .slice(0, 8);
}
export function readiness(points: Point[]) {
  const decisionIds = new Set<string>(decisions.map((item) => item[0]));
  const settled = new Set(
    points
      .filter(
        (p) =>
          p.verified && p.label === "confirmed" && p.decisionId && decisionIds.has(p.decisionId),
      )
      .map((p) => p.decisionId),
  );
  return { count: settled.size, total: decisions.length };
}

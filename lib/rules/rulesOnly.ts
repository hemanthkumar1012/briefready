import type { Point } from "../types";
import { id } from "../types";
import type { Scan } from "./scan";
import { deliverables, features } from "./lexicon";
const mk = (p: Partial<Point>): Point => ({
  id: id(),
  category: "other",
  label: "confirmed",
  summary: "",
  quote: null,
  reason: null,
  question: null,
  decisionId: null,
  span: null,
  verified: true,
  source: "rule",
  ...p,
});
export function rulesOnlyPoints(text: string, s: Scan): Point[] {
  const out: Point[] = [];
  const sentence = (pos: number) => s.sentences.find((x) => pos >= x.start && pos <= x.end);
  const hedged = (pos: number) => {
    const x = sentence(pos);
    return !!x && s.hedges.some((h) => h.start >= x.start && h.start <= x.end);
  };
  for (const v of s.vague)
    out.push(
      mk({
        category: "style",
        label: "unclear",
        summary: `Meaning of '${v.term}'`,
        quote: v.term,
        reason: v.entry.reason,
        question: v.entry.question,
        decisionId: v.entry.decisionId,
        span: [v.start, v.end],
      }),
    );
  for (const [words, category] of [
    [deliverables, "deliverable"],
    [features, "feature"],
  ] as const)
    for (const word of words) {
      const re = new RegExp(`\\b${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, `gi`);
      for (const m of text.matchAll(re)) {
        const h = hedged(m.index!);
        out.push(
          mk({
            category,
            label: h ? "unclear" : "confirmed",
            summary: m[0],
            quote: m[0],
            reason: h ? "Stated as a wish, not a commitment" : null,
            question: h ? `Is ${m[0]} a firm requirement?` : null,
            decisionId: category === "deliverable" ? "deliverable" : "features",
            span: [m.index!, m.index! + m[0].length],
          }),
        );
      }
    }
  for (const d of s.dates) {
    const h = hedged(d.start) || /soon|next month/i.test(d.text);
    out.push(
      mk({
        category: "date",
        label: h ? "unclear" : "confirmed",
        summary: d.text,
        quote: d.text,
        reason: h ? "Relative or hedged deadline" : null,
        question: h ? "What is the latest date this must go live?" : null,
        decisionId: "deadline",
        span: [d.start, d.end],
      }),
    );
  }
  for (const m of s.money) {
    const h = hedged(m.start);
    out.push(
      mk({
        category: "budget",
        label: h ? "unclear" : "confirmed",
        summary: m.text,
        quote: m.text,
        reason: h ? "Budget is approximate" : null,
        question: h ? "What budget range do you have in mind?" : null,
        decisionId: "budget",
        span: [m.start, m.end],
      }),
    );
  }
  for (const m of text.matchAll(
    /(?:we|i)(?:'ll| will)\s+(?:send|provide|give|share|write)\s+[^.!?\n]+/gi,
  )) {
    const q = m[0];
    out.push(
      mk({
        category: "responsibility",
        summary: q,
        quote: q,
        decisionId: /photos|text|content|logo|images/i.test(q) ? "content" : null,
        span: [m.index!, m.index! + q.length],
      }),
    );
  }
  return out.filter(
    (p, i, a) =>
      !a.slice(0, i).some((x) => x.span?.[0] === p.span?.[0] && x.category === p.category),
  );
}

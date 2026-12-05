import type { Point } from "../types";
import { id } from "../types";
import type { Scan } from "./scan";
import { isHedgedAt } from "./scan";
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
  const contentSpans = Array.from(
    text.matchAll(/(?:we|i)(?:'ll| will)\s+(?:send|provide|give|share|write)\s+[^.!?\n]+/gi),
  ).map((match) => [match.index!, match.index! + match[0].length]);
  const hedged = (start: number, end: number) => isHedgedAt(s, [start, end]);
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
        if (
          category === "feature" &&
          contentSpans.some(([start, end]) => m.index! >= start && m.index! < end)
        )
          continue;
        const h = hedged(m.index!, m.index! + m[0].length);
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
    const h = hedged(d.start, d.end) || /soon|next month/i.test(d.text);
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
    const h = hedged(m.start, m.end);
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
  for (const m of text.matchAll(
    /\b(?:i run|we run|our|my)\s+(?:(?:a|an|the)\s+)?([^,.!?\n]+(?:\s+in\s+[^,.!?\n]+)?)/gi,
  )) {
    const quote = m[1].trim();
    const start = m.index! + m[0].lastIndexOf(m[1]);
    out.push(
      mk({
        category: "audience",
        summary: quote.replace(/^(?:a|an|the)\s+/i, ""),
        quote,
        decisionId: "client",
        span: [start, start + quote.length],
      }),
    );
  }
  return out.filter(
    (p, i, a) =>
      !a.slice(0, i).some((x) => x.span?.[0] === p.span?.[0] && x.category === p.category),
  );
}

import type { AnalysisResult, Point } from "./types";
import { id } from "./types";
import { decisions, isHedgedAt, rulesOnlyPoints, scan, verifyQuote } from "./engine";
import { extractWithGemini } from "./gemini";
const missing = (decisionId: string): Point => {
  const d = decisions.find((x) => x[0] === decisionId)!;
  return {
    id: id(),
    category: "other",
    label: "missing",
    summary: d[1],
    quote: null,
    reason: "Not stated in the request",
    question: d[3],
    decisionId,
    span: null,
    verified: false,
    source: "checklist",
  };
};
const normalized = (value: string) =>
  value
    .toLowerCase()
    .replace(/[“”‘’]/g, "'")
    .replace(/\s+/g, " ")
    .trim();
const resolveDecisionId = (
  decisionId: string | null,
  category: Point["category"],
  summary: string,
  quote: string | null,
) => {
  if (decisionId && decisionId !== "none") return decisionId;
  const byCategory: Partial<Record<Point["category"], string>> = {
    deliverable: "deliverable",
    feature: "features",
    date: "deadline",
    budget: "budget",
    responsibility: "content",
    content: "content",
    style: "style",
    audience: "client",
  };
  if (byCategory[category]) return byCategory[category]!;
  const text = `${summary} ${quote || ""}`;
  if (/\b(?:page|screen)s?\b/i.test(text)) return "pages";
  if (/\b(?:domain|hosting)\b/i.test(text)) return "hosting";
  if (/\b(?:support|maintenance)\b/i.test(text)) return "support";
  if (/\b(?:approve|approval|revision)\b/i.test(text)) return "approval";
  return "none";
};
const overlaps = (a: Point, b: Point) =>
  !!a.span && !!b.span && a.span[0] < b.span[1] && b.span[0] < a.span[1];
const dedupePoints = (points: Point[]) => {
  const result: Point[] = [];
  for (const point of points) {
    const quote = point.quote ? normalized(point.quote) : "";
    const duplicate = result.findIndex(
      (item) =>
        (quote && item.quote && normalized(item.quote) === quote && item.label === point.label) ||
        (overlaps(item, point) && (item.label === point.label || item.source !== point.source)),
    );
    if (duplicate < 0) result.push(point);
    else if (result[duplicate].source === "rule" && point.source === "ai")
      result[duplicate] = point;
  }
  return result;
};
export async function analyse(text: string): Promise<AnalysisResult> {
  const clean = text.trim();
  if (clean.length < 15 || clean.split(/\s+/).length < 3)
    throw new Error(
      "Please paste the client's request — for example: 'Need a website for my bakery with menu and contact form by 15 January.'",
    );
  if (clean.length > 5000) throw new Error("Please keep the request under 5,000 characters.");
  const scanned = scan(clean);
  let points: Point[] = [],
    needsReview: Point[] = [],
    mode: "ai" | "rules-only" = "rules-only",
    notices: string[] = [],
    isProjectRequest: boolean | undefined,
    projectType: AnalysisResult["projectType"] | undefined;
  if (process.env.GEMINI_API_KEY)
    try {
      const ai = await extractWithGemini(clean, scanned);
      mode = "ai";
      isProjectRequest = ai.isProjectRequest;
      projectType = ai.projectType;
      points = ai.points
        .map((p) => {
          const v = verifyQuote(clean, p.quote);
          if (!v) {
            needsReview.push({ ...p, id: id(), span: null, verified: false, source: "ai" });
            return null;
          }
          const h = isHedgedAt(scanned, v.span);
          const vague = scanned.vague.find((x) => x.start < v.span[1] && v.span[0] < x.end);
          const decisionId = resolveDecisionId(p.decisionId, p.category, p.summary, p.quote);
          return {
            ...p,
            decisionId,
            id: id(),
            span: v.span,
            verified: true,
            source: "ai",
            label: h ? "unclear" : p.label,
            reason:
              vague?.entry.reason ?? (h ? "Hedged wording — not a firm commitment" : p.reason),
          };
        })
        .filter(Boolean) as Point[];
      const missingDetails = new Map(
        ai.extraMissing.map((extra) => [
          resolveDecisionId(extra.decisionId, "other", extra.summary, extra.question),
          extra,
        ]),
      );
      for (const decisionId of ai.missingDecisionIds)
        if (decisions.some((d) => d[0] === decisionId) && !missingDetails.has(decisionId))
          missingDetails.set(decisionId, {
            summary: "",
            reason: "",
            question: "",
            decisionId,
          });
      points = points.map((point) => ({
        ...point,
        decisionId: resolveDecisionId(point.decisionId, point.category, point.summary, point.quote),
      }));
      const rule = rulesOnlyPoints(clean, scanned).map((point) => ({
        ...point,
        decisionId: resolveDecisionId(point.decisionId, point.category, point.summary, point.quote),
      }));
      points = dedupePoints([...points, ...rule]);
      for (const d of decisions) {
        if (points.some((point) => point.decisionId === d[0])) continue;
        const extra = missingDetails.get(d[0]);
        const point = missing(d[0]);
        if (extra) {
          point.reason = extra.reason || point.reason;
          point.question = extra.question || point.question;
        }
        points.push(point);
      }
    } catch {
      notices.push(
        "AI unavailable right now — showing rule-based results. You can still edit and copy everything.",
      );
    }
  if (mode === "rules-only") {
    points = dedupePoints(
      rulesOnlyPoints(clean, scanned).map((point) => ({
        ...point,
        decisionId: resolveDecisionId(point.decisionId, point.category, point.summary, point.quote),
      })),
    );
    if (!notices.length) notices.push("Running in rules-only mode (no AI key configured).");
    for (const d of decisions)
      if (!points.some((p) => p.decisionId === d[0])) points.push(missing(d[0]));
  }
  isProjectRequest ??= /\b(need|build|website|app|design|redesign|develop|create)\b/i.test(clean);
  projectType ??= /mobile app/i.test(clean)
    ? "mobile app"
    : /store|ecommerce|ordering/i.test(clean)
      ? "online store"
      : /website|web/i.test(clean)
        ? "website"
        : "unknown";
  if (!isProjectRequest)
    notices.push(
      "This does not look like a project request. Nothing has been assumed — all brief fields are To be confirmed.",
    );
  return {
    request: clean,
    mode,
    isProjectRequest,
    projectType,
    notices,
    points,
    needsReview,
    createdAt: new Date().toISOString(),
  };
}

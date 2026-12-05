import type { AnalysisResult, Point } from "./types";
import { id } from "./types";
import { decisions, rulesOnlyPoints, scan, verifyQuote } from "./engine";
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
          const sentence = scanned.sentences.find(
            (x) => v.span[0] >= x.start && v.span[0] <= x.end,
          );
          const h = scanned.hedges.find(
            (x) => sentence && x.start >= sentence.start && x.start <= sentence.end,
          );
          return {
            ...p,
            id: id(),
            span: v.span,
            verified: true,
            source: "ai",
            label: h ? "unclear" : p.label,
            reason: h ? "Hedged wording — not a firm commitment" : p.reason,
          };
        })
        .filter(Boolean) as Point[];
      for (const decisionId of ai.missingDecisionIds)
        if (
          decisions.some((d) => d[0] === decisionId) &&
          !points.some((p) => p.decisionId === decisionId)
        )
          points.push(missing(decisionId));
      for (const extra of ai.extraMissing)
        if (!points.some((p) => p.summary === extra.summary))
          points.push({
            id: id(),
            category: "other",
            label: "missing",
            summary: extra.summary,
            quote: null,
            reason: extra.reason,
            question: extra.question,
            decisionId: extra.decisionId,
            span: null,
            verified: false,
            source: "checklist",
          });
    } catch {
      notices.push(
        "AI unavailable right now — showing rule-based results. You can still edit and copy everything.",
      );
    }
  const rule = rulesOnlyPoints(clean, scanned);
  if (mode === "rules-only") {
    points = rule;
    if (!notices.length) notices.push("Running in rules-only mode (no AI key configured).");
  } else
    for (const p of rule)
      if (!points.some((x) => x.span && p.span && x.span[0] === p.span[0])) points.push(p);
  for (const d of decisions)
    if (!points.some((p) => p.decisionId === d[0])) points.push(missing(d[0]));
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

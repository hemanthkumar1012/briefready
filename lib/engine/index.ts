/** Browser-safe exports used by both the API pipeline and offline fallback. */
export { scan } from "../rules/scan";
export { isHedgedAt } from "../rules/scan";
export { rulesOnlyPoints } from "../rules/rulesOnly";
export { verifyQuote } from "../verify";
export { decisions, decision } from "../checklist";
export { buildBrief, buildChecklist, buildQuestions, readiness } from "../compose";
export { briefMarkdown, briefText, questionsText } from "../format";

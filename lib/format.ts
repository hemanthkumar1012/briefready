import type { BriefField, Question } from "./types";
export const briefText = (f: BriefField[]) =>
  f.map((x) => `${x.label}: ${x.value || "To be confirmed"}`).join("\n");
export const questionsText = (q: Question[]) =>
  `Hi, thank you for sharing the details. Before I prepare the quote and timeline, could you please help me with a few questions?\n\n${q.map((x, i) => `${i + 1}. ${x.text}`).join("\n")}\n\nThank you!`;
/** Formats the evidence-derived brief for a Markdown message. */
export const briefMarkdown = (fields: BriefField[]) =>
  fields
    .map((field) => "**" + field.label + ":** " + (field.value || "To be confirmed"))
    .join("\n\n");

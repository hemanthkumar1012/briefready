import { z } from "zod";
export const labels = ["confirmed", "unclear", "missing"] as const;
export const categories = [
  "deliverable",
  "feature",
  "constraint",
  "date",
  "responsibility",
  "budget",
  "audience",
  "style",
  "content",
  "other",
] as const;
export const decisionIds = [
  "deliverable",
  "pages",
  "features",
  "deadline",
  "budget",
  "content",
  "approval",
  "style",
  "hosting",
  "support",
  "client",
  "none",
] as const;
export type Label = (typeof labels)[number];
export type Category = (typeof categories)[number];
export const PointSchema = z.object({
  id: z.string(),
  category: z.enum(categories),
  label: z.enum(labels),
  summary: z.string(),
  quote: z.string().nullable(),
  reason: z.string().nullable(),
  question: z.string().nullable(),
  decisionId: z.string().nullable(),
  span: z.tuple([z.number(), z.number()]).nullable(),
  verified: z.boolean(),
  source: z.enum(["ai", "rule", "checklist", "user"]),
});
export type Point = z.infer<typeof PointSchema>;
export interface Question {
  id: string;
  text: string;
  priority: "high" | "medium" | "low";
  pointIds: string[];
}
export interface BriefField {
  key: string;
  label: string;
  value: string | null;
  sourcePointIds: string[];
  edited: boolean;
}
export interface AnalysisResult {
  request: string;
  mode: "ai" | "rules-only";
  isProjectRequest: boolean;
  projectType:
    "website" | "mobile app" | "online store" | "branding" | "software" | "other" | "unknown";
  notices: string[];
  points: Point[];
  needsReview: Point[];
  createdAt: string;
}
export const AiPointSchema = z.object({
  category: z.enum(categories),
  label: z.enum(["confirmed", "unclear"]),
  summary: z.string(),
  quote: z.string(),
  reason: z.string().nullable(),
  question: z.string().nullable(),
  decisionId: z.enum(decisionIds),
});
export const AiResponseSchema = z.object({
  isProjectRequest: z.boolean(),
  projectType: z.enum([
    "website",
    "mobile app",
    "online store",
    "branding",
    "software",
    "other",
    "unknown",
  ]),
  points: z.array(AiPointSchema).max(20),
  missingDecisionIds: z.array(z.enum(decisionIds)),
  extraMissing: z.array(
    z.object({
      summary: z.string(),
      reason: z.string(),
      question: z.string(),
      decisionId: z.enum(decisionIds),
    }),
  ),
});
export type AiResponse = z.infer<typeof AiResponseSchema>;
export const id = () => Math.random().toString(36).slice(2, 10);

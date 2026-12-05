import { afterEach, describe, expect, it, vi } from "vitest";
import { decisions } from "../lib/checklist";
import { buildBrief } from "../lib/compose";
import { samples } from "../lib/samples";
import type { AiResponse } from "../lib/types";

vi.mock("../lib/gemini", () => ({
  extractWithGemini: vi.fn(),
}));

import { extractWithGemini } from "../lib/gemini";
import { analyse } from "../lib/pipeline";
import { getHighlightSpans } from "../components/OriginalPanel";

const bakeryRequest = samples[1];
const aiResult: AiResponse = {
  isProjectRequest: true,
  projectType: "website",
  points: [
    {
      category: "deliverable",
      label: "confirmed",
      summary: "Website",
      quote: "website for my shop",
      reason: null,
      question: null,
      decisionId: "none",
    },
    {
      category: "feature",
      label: "confirmed",
      summary: "Menu, photos and a contact form",
      quote: "menu, photos and a contact form",
      reason: null,
      question: null,
      decisionId: "none",
    },
    {
      category: "feature",
      label: "unclear",
      summary: "Online ordering",
      quote: "Online ordering",
      reason: null,
      question: "Is online ordering required?",
      decisionId: "none",
    },
    {
      category: "date",
      label: "unclear",
      summary: "before Sankranti",
      quote: "before Sankranti",
      reason: null,
      question: "What is the latest date this must go live?",
      decisionId: "none",
    },
  ],
  missingDecisionIds: [],
  extraMissing: [],
};

const expectBakeryRegression = (result: Awaited<ReturnType<typeof analyse>>) => {
  const brief = buildBrief(result.points);
  expect(brief.find((field) => field.key === "deliverable")?.value?.toLowerCase()).toContain(
    "website",
  );
  const features = brief.find((field) => field.key === "features")?.value || "";
  for (const feature of ["menu", "photos", "contact form"])
    expect(features.match(new RegExp(feature, "gi"))).toHaveLength(1);
  expect(
    result.points.some(
      (point) => point.label === "confirmed" && point.decisionId === "deliverable",
    ),
  ).toBe(true);
  if (result.mode === "ai")
    expect(
      result.points.some(
        (point) => point.label === "confirmed" && /website for my shop/i.test(point.quote || ""),
      ),
    ).toBe(true);
  expect(
    result.points.some(
      (point) => point.label === "unclear" && /online ordering/i.test(point.quote || ""),
    ),
  ).toBe(true);
  expect(
    result.points.some(
      (point) => point.label === "unclear" && /before sankranti/i.test(point.quote || ""),
    ),
  ).toBe(true);
  expect(result.points.some((point) => /\bnice\b/i.test(point.quote || ""))).toBe(false);
  expect(
    result.points
      .filter((point) => point.quote?.toLowerCase() === "quickly")
      .every((point) => !/hedged wording/i.test(point.reason || "")),
  ).toBe(true);
  for (let i = 0; i < result.points.length; i++)
    for (let j = i + 1; j < result.points.length; j++) {
      const a = result.points[i];
      const b = result.points[j];
      if (a.span && b.span && a.label === b.label)
        expect(a.span[0] < b.span[1] && b.span[0] < a.span[1]).toBe(false);
    }
  for (const [decisionId] of decisions) {
    const points = result.points.filter((point) => point.decisionId === decisionId);
    const hasEvidence = points.some(
      (point) => point.verified && ["confirmed", "unclear"].includes(point.label),
    );
    expect(points.filter((point) => point.label === "missing")).toHaveLength(hasEvidence ? 0 : 1);
  }
  expect(
    result.points.some(
      (point) => point.label === "missing" && point.summary === "What is being built",
    ),
  ).toBe(false);
  expect(getHighlightSpans(result.request, result.points)).not.toHaveLength(0);
};

afterEach(() => {
  delete process.env.GEMINI_API_KEY;
  vi.clearAllMocks();
});

describe("bakery request regressions", () => {
  it("handles combined Gemini features without duplicate rule spans", async () => {
    process.env.GEMINI_API_KEY = "mock-key";
    vi.mocked(extractWithGemini).mockResolvedValue(aiResult);

    const result = await analyse(bakeryRequest);

    expect(result.mode).toBe("ai");
    expectBakeryRegression(result);
  });

  it("handles the bakery request in rules-only mode", async () => {
    const result = await analyse(bakeryRequest);

    expect(result.mode).toBe("rules-only");
    expectBakeryRegression(result);
  });
});

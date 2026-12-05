import { describe, it, expect } from "vitest";
import { buildBrief, buildQuestions } from "../lib/compose";
import type { Point } from "../lib/types";
const point = (x: Partial<Point>): Point => ({
  id: "1",
  category: "feature",
  label: "confirmed",
  summary: "Contact form",
  quote: "contact form",
  reason: null,
  question: null,
  decisionId: "features",
  span: [0, 12],
  verified: true,
  source: "rule",
  ...x,
});
describe("compose", () => {
  it("uses only verified confirmed points", () => {
    expect(
      buildBrief([point({}), point({ id: "2", verified: false, summary: "Hidden" })]).find(
        (x) => x.key === "features",
      )?.value,
    ).toBe("Contact form");
  });
  it("applies overrides", () =>
    expect(
      buildBrief([point({})], { features: "Edited" }).find((x) => x.key === "features")?.edited,
    ).toBe(true));
  it("limits questions", () =>
    expect(
      buildQuestions(
        Array.from({ length: 10 }, (_, i) =>
          point({
            id: String(i),
            label: "missing",
            verified: false,
            question: "Question " + i,
            decisionId: null,
          }),
        ),
      ).length,
    ).toBe(8));
});

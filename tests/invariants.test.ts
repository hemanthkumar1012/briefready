import { describe, expect, it } from "vitest";
import fixtures from "./fixtures/requests.json";
import { analyse } from "../lib/pipeline";
import { buildBrief } from "../lib/compose";
describe("rules-only invariants", () => {
  it("keeps confirmed evidence and brief sources trustworthy", async () => {
    delete process.env.GEMINI_API_KEY;
    for (const request of fixtures) {
      if (request.split(/\s+/).length < 3 || request.length < 15) continue;
      const result = await analyse(request);
      for (const point of result.points.filter((point) => point.label === "confirmed")) {
        expect(point.verified).toBe(true);
        expect(
          request.slice(point.span![0], point.span![1]).toLowerCase().replace(/\s+/g, " "),
        ).toBe(point.quote!.toLowerCase().replace(/\s+/g, " "));
      }
      for (const field of buildBrief(result.points).filter((field) => field.value)) {
        expect(
          field.sourcePointIds.some((id) =>
            result.points.some((point) => point.id === id && point.label === "confirmed"),
          ),
        ).toBe(true);
      }
    }
  });
});

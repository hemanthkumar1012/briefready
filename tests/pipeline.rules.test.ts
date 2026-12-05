import { describe, it, expect } from "vitest";
import { analyse } from "../lib/pipeline";
describe("rules pipeline", () =>
  it("finds confirmed, unclear and missing points", async () => {
    const r = await analyse("Build a modern website quickly.");
    expect(
      r.points.some((p) => p.label === "confirmed" && p.quote?.toLowerCase() === "website"),
    ).toBe(true);
    expect(r.points.some((p) => p.label === "unclear" && p.quote?.toLowerCase() === "modern")).toBe(
      true,
    );
    expect(r.points.filter((p) => p.label === "missing").length).toBeGreaterThan(3);
  }));

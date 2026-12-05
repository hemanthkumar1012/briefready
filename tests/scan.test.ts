import { describe, it, expect } from "vitest";
import { scan } from "../lib/rules/scan";
describe("scan", () =>
  it("finds vague terms", () => {
    const s = scan("Build a modern website quickly.");
    expect(s.vague.map((x) => x.term.toLowerCase())).toContain("modern");
    expect(s.vague.map((x) => x.term.toLowerCase())).toContain("quickly");
  }));

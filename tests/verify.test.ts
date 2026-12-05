import { describe, it, expect } from "vitest";
import { verifyQuote } from "../lib/verify";
describe("verify", () =>
  it("matches normalised quote", () =>
    expect(verifyQuote("A modern website", "modern")).not.toBeNull()));

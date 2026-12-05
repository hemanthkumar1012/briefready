import { describe, expect, it } from "vitest";
import { analyse } from "../lib/pipeline";
import { parseGeminiJson } from "../lib/gemini";
import { scan } from "../lib/engine";
import { GET } from "../app/api/health/route";

const valid =
  '{"isProjectRequest":true,"projectType":"website","points":[],"missingDecisionIds":[],"extraMissing":[]}';
describe("JSON repair", () => {
  it("accepts fenced JSON", () =>
    expect(
      parseGeminiJson(
        "~~~json\n" + valid + "\n~~~".replace(/~~~/g, String.fromCharCode(96).repeat(3)),
      ).success,
    ).toBe(true));
  it("accepts extra surrounding text", () =>
    expect(parseGeminiJson("Here: " + valid + " thanks").success).toBe(true));
  it("throws on malformed JSON", () => expect(() => parseGeminiJson("not JSON")).toThrow());
});
describe("health endpoint", () => {
  it("has the safe health shape", async () => {
    const body = await (await GET()).json();
    expect(body.ok).toBe(true);
    expect(typeof body.aiConfigured).toBe("boolean");
    expect(typeof body.model).toBe("string");
  });
});
describe("input resilience", () => {
  it.each([
    ["empty", ""],
    ["two words", "build website"],
    ["too long", "word ".repeat(1001)],
  ])("rejects %s", async (_, text) => await expect(analyse(text)).rejects.toThrow());
  it.each([
    ["non request", "hi how are you doing today friend", false],
    ["emoji", "Build a website 😀 with menu for ₹30,000", true],
    ["Hinglish", "Mujhe ek modern website chahiye jaldi", true],
    ["contradiction", "We need 5 pages. Actually a single-page site is enough.", true],
    ["website", "Build a website with a contact form by 15 March.", true],
    ["app", "Build a mobile app with booking and payment.", true],
    ["budget", "Need a landing page with budget ₹20,000.", true],
    ["responsibility", "Build a website. We will send the photos.", true],
    ["date", "Need a website before Diwali.", true],
    ["hedge", "Maybe build a website with a menu.", true],
    ["vague", "Build a modern website quickly.", true],
    ["features", "Build a website with gallery and newsletter.", true],
    ["store", "Create an online store with cart and checkout.", true],
    ["branding", "Design a logo for my bakery.", true],
    ["software", "Develop a dashboard for our sales team.", true],
    ["unicode", "నా shop కోసం website కావాలి ₹50000", true],
  ])("handles %s", async (_, text, project) => {
    delete process.env.GEMINI_API_KEY;
    const result = await analyse(text);
    expect(result.isProjectRequest).toBe(project);
    for (const point of result.points.filter((point) => point.verified))
      expect(text.slice(point.span![0], point.span![1])).toBe(point.quote);
  });
});
describe("browser engine", () => {
  it.each([
    "Build a modern website quickly.",
    "Need a website with menu and contact form.",
    "Build an app with booking.",
    "Please design a logo.",
    "Need an online store.",
    "Make a dashboard quickly.",
    "Need a website by 15 March.",
    "Budget ₹30,000 for a site.",
  ])("scans without server: %s", (text) => expect(scan(text).sentences.length).toBeGreaterThan(0));
});

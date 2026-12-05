import { vagueTerms, hedges } from "./lexicon";
export type Scan = {
  sentences: { start: number; end: number; text: string }[];
  vague: { term: string; start: number; end: number; entry: (typeof vagueTerms)[number] }[];
  hedges: { phrase: string; start: number; end: number; sentenceIndex: number }[];
  dates: { text: string; start: number; end: number }[];
  money: { text: string; start: number; end: number }[];
};
const all = (text: string, re: RegExp) =>
  Array.from(text.matchAll(re)).map((m) => ({
    text: m[0],
    start: m.index!,
    end: m.index! + m[0].length,
  }));
export function scan(text: string): Scan {
  const sentences: { start: number; end: number; text: string }[] = [];
  let start = 0;
  for (const m of text.matchAll(/[.!?\n]+/g)) {
    const end = m.index!;
    if (text.slice(start, end).trim()) sentences.push({ start, end, text: text.slice(start, end) });
    start = m.index! + m[0].length;
  }
  if (text.slice(start).trim())
    sentences.push({ start, end: text.length, text: text.slice(start) });
  const hedge = hedges.flatMap((phrase) =>
    all(text, new RegExp(phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi")).map((x) => ({
      ...x,
      phrase: x.text,
      sentenceIndex: sentences.findIndex((s) => x.start >= s.start && x.start <= s.end),
    })),
  );
  const vague = vagueTerms.flatMap((entry) =>
    all(text, new RegExp(`\\b${entry.term.replace("-", "\\-")}\\b`, `gi`))
      .filter((x) => !hedge.some((h) => x.start < h.end && h.start < x.end))
      .map((x) => ({
        ...x,
        term: x.text,
        entry,
      })),
  );
  const dates = all(
    text,
    /\b(?:\d{1,2}\s+(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2}|\d{1,2}\/\d{1,2}\/\d{2,4}|by\s+Friday|in\s+\d+\s+weeks?|within\s+\d+\s+days?|before\s+(?:Diwali|Sankranti|Christmas)|next month|end of the month)\b/gi,
  );
  const money = all(
    text,
    /(?:₹|Rs\.?|INR|\$)\s?\d[\d,]*(?:k)?\b|\bbudget\s+(?:of|is)\s+\d[\d,]*(?:k)?\b/gi,
  );
  return { sentences, vague, hedges: hedge, dates, money };
}

export function isHedgedAt(scan: Scan, span: [number, number]): boolean {
  const sentence = scan.sentences.find((item) => span[0] >= item.start && span[0] <= item.end);
  if (!sentence) return false;
  return scan.hedges.some((hedge) => {
    if (hedge.start < sentence.start || hedge.end > sentence.end) return false;
    if (span[0] < hedge.end && hedge.start < span[1]) return true;
    const gapStart = Math.min(span[1], hedge.end);
    const gapEnd = Math.max(span[0], hedge.start);
    const between = scan.sentences[hedge.sentenceIndex]?.text.slice(
      gapStart - sentence.start,
      gapEnd - sentence.start,
    );
    if (!between || /[,;]|\b(?:but|and)\b/i.test(between)) return false;
    return (between.match(/[\p{L}\p{N}]+/gu) || []).length <= 4;
  });
}

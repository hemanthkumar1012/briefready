import { scan } from "./rules/scan";
const normal = (s: string) =>
  s
    .toLowerCase()
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[–—]/g, "-")
    .replace(/\s+/g, " ")
    .replace(/^[\s.,;:!?]+|[\s.,;:!?]+$/g, "");
export function verifyQuote(
  original: string,
  quote: string,
  preferSentence?: { start: number; end: number },
): { span: [number, number] } | null {
  if (!quote || quote.length < 2 || quote.length > 300) return null;
  const q = normal(quote);
  const chars: number[] = [];
  let norm = "",
    last = false;
  for (let i = 0; i < original.length; i++) {
    let c = original[i]
      .toLowerCase()
      .replace(/[“”]/, '"')
      .replace(/[‘’]/, "'")
      .replace(/[–—]/, "-");
    if (/\s/.test(c)) {
      if (last) continue;
      c = " ";
      last = true;
    } else last = false;
    norm += c;
    chars.push(i);
  }
  const hits: number[] = [];
  let at = norm.indexOf(q);
  while (at >= 0) {
    hits.push(at);
    at = norm.indexOf(q, at + 1);
  }
  if (hits.length) {
    const pos =
      hits.find(
        (x) =>
          preferSentence &&
          chars[x] >= preferSentence.start &&
          chars[Math.min(chars.length - 1, x + q.length - 1)] <= preferSentence.end,
      ) ?? hits[0];
    return { span: [chars[pos], chars[pos + q.length - 1] + 1] };
  }
  const qt = q.match(/[\p{L}\p{N}]+/gu) || [];
  if (!qt.length) return null;
  let best: { score: number; start: number; end: number } | null = null;
  for (const s of scan(original).sentences) {
    const words = Array.from(s.text.matchAll(/[\p{L}\p{N}]+/gu));
    for (let n = Math.max(1, qt.length - 1); n <= qt.length + 1; n++)
      for (let i = 0; i + n <= words.length; i++) {
        const a = words.slice(i, i + n).map((x) => x[0].toLowerCase());
        let x = 0,
          y = 0,
          l = 0;
        while (x < a.length && y < qt.length) {
          if (a[x] === qt[y]) {
            l++;
            x++;
            y++;
          } else y++;
        }
        const score = (2 * l) / (a.length + qt.length);
        if (score >= 0.9 && (!best || score > best.score))
          best = {
            score,
            start: s.start + words[i].index!,
            end: s.start + words[i + n - 1].index! + words[i + n - 1][0].length,
          };
      }
  }
  return best ? { span: [best.start, best.end] } : null;
}

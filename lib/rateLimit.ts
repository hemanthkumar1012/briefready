const hits = new Map<string, number[]>();
export function allowed(ip: string) {
  const now = Date.now(),
    a = (hits.get(ip) || []).filter((x) => now - x < 60000);
  if (a.length >= 10) return false;
  a.push(now);
  hits.set(ip, a);
  return true;
}

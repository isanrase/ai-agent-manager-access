import { rateLimitPerMinute } from "@/lib/mode";

const hits = new Map<string, number[]>();

export function resetRateLimit(): void {
  hits.clear();
}

export function consumeRateLimit(
  key: string,
  now = Date.now(),
  limit = rateLimitPerMinute(),
  windowMs = 60_000,
): { ok: true } | { ok: false; retryAfter: number } {
  const recent = (hits.get(key) ?? []).filter((stamp) => now - stamp < windowMs);
  if (recent.length >= limit) {
    hits.set(key, recent);
    const oldest = recent[0] ?? now;
    const retryAfter = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
    return { ok: false, retryAfter };
  }
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5_000) {
    for (const [bucket, stamps] of hits) {
      if (stamps.every((stamp) => now - stamp >= windowMs)) hits.delete(bucket);
    }
  }
  return { ok: true };
}

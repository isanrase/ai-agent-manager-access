import { describe, expect, it } from "vitest";

import { consumeRateLimit, resetRateLimit } from "@/lib/rate-limit";

describe("consumeRateLimit", () => {
  it("blocks the next call inside the window", () => {
    resetRateLimit();
    expect(consumeRateLimit("ip", 1_000, 2, 60_000).ok).toBe(true);
    expect(consumeRateLimit("ip", 1_500, 2, 60_000).ok).toBe(true);
    const blocked = consumeRateLimit("ip", 2_000, 2, 60_000);
    expect(blocked.ok).toBe(false);
    if (!blocked.ok) expect(blocked.retryAfter).toBeGreaterThan(0);
    expect(consumeRateLimit("other", 2_000, 2, 60_000).ok).toBe(true);
  });
});

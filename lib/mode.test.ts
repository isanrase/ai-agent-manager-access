import { describe, expect, it } from "vitest";

import {
  followerTtlSeconds,
  forceRefreshSeconds,
  resolveMode,
} from "@/lib/mode";

describe("resolveMode", () => {
  it("uses mock when no mode and no token are set", () => {
    expect(resolveMode({})).toMatchObject({ mode: "mock" });
  });

  it("uses x_api when a token is present and the mode is unset", () => {
    expect(resolveMode({ X_BEARER_TOKEN: "token" })).toEqual({
      mode: "x_api",
      fallback: null,
    });
  });

  it("falls back to mock when x_api is requested without a token", () => {
    const resolved = resolveMode({ FOLLOW_CHECK_MODE: "x_api", X_BEARER_TOKEN: "  " });
    expect(resolved.mode).toBe("mock");
    expect(resolved.fallback).toMatch(/X_BEARER_TOKEN/);
  });

  it("keeps an explicit mock mode even if a token exists", () => {
    expect(
      resolveMode({ FOLLOW_CHECK_MODE: "mock", X_BEARER_TOKEN: "token" }).mode,
    ).toBe("mock");
  });

  it("defaults the follower cache to 10 minutes and force refresh to 60 seconds", () => {
    expect(followerTtlSeconds({})).toBe(600);
    expect(forceRefreshSeconds({})).toBe(60);
    expect(followerTtlSeconds({ FOLLOW_CACHE_TTL_SECONDS: "120" })).toBe(120);
    expect(forceRefreshSeconds({ FOLLOW_FORCE_REFRESH_SECONDS: "45" })).toBe(45);
  });
});

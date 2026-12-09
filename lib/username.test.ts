import { describe, expect, it } from "vitest";

import { cleanTypedUsername, parseUsername } from "@/lib/username";

describe("parseUsername", () => {
  it("accepts a handle with or without @", () => {
    expect(parseUsername("maria_ai")).toEqual({ ok: true, username: "maria_ai" });
    expect(parseUsername("@Maria_AI")).toEqual({ ok: true, username: "Maria_AI" });
    expect(parseUsername("  @@xIsmaelRamirez  ")).toEqual({
      ok: true,
      username: "xIsmaelRamirez",
    });
  });

  it("accepts X and Twitter profile URLs", () => {
    expect(parseUsername("https://x.com/maria_ai")).toEqual({
      ok: true,
      username: "maria_ai",
    });
    expect(parseUsername("https://twitter.com/maria_ai/")).toEqual({
      ok: true,
      username: "maria_ai",
    });
    expect(parseUsername("https://mobile.x.com/maria_ai?s=21")).toEqual({
      ok: true,
      username: "maria_ai",
    });
    expect(parseUsername("x.com/@Ada_Lovelace")).toEqual({
      ok: true,
      username: "Ada_Lovelace",
    });
  });

  it("strips a leading @ and pasted profile URLs in the field", () => {
    expect(cleanTypedUsername("@maria_ai")).toBe("maria_ai");
    expect(cleanTypedUsername("@@ada")).toBe("ada");
    expect(cleanTypedUsername("https://x.com/maria_ai")).toBe("maria_ai");
    expect(cleanTypedUsername("https://twitter.com/maria_ai/")).toBe("maria_ai");
    expect(cleanTypedUsername("maria")).toBe("maria");
  });

  it("rejects anything that is not a single profile", () => {
    for (const value of [
      "",
      "@",
      "has space",
      "aaaaaaaaaaaaaaaa",
      "bad-name",
      "https://example.com/maria_ai",
      "https://x.com/maria_ai/status/1",
      "https://x.com/intent/follow",
    ]) {
      expect(parseUsername(value).ok).toBe(false);
    }
  });
});

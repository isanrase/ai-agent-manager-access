import { describe, expect, it } from "vitest";

import { BASE_PATH, legacyRedirect, PUBLIC_URL, withBase } from "@/lib/public-path";

describe("public path", () => {
  it("keeps the invitation URL without a trailing slash", () => {
    expect(PUBLIC_URL).toBe("https://caio.certiprof.com/ai-governance-invitation");
    expect(withBase("/")).toBe(BASE_PATH);
    expect(withBase("/api/go?lang=es")).toBe("/ai-governance-invitation/api/go?lang=es");
  });

  it("redirects only the old host and keeps the query string", () => {
    expect(legacyRedirect("agent.ismaelramirez.com", "/api/go", "?lang=es")).toBe(
      "https://caio.certiprof.com/ai-governance-invitation/api/go?lang=es",
    );
    expect(legacyRedirect("agent.ismaelramirez.com:443", "/", "")).toBe(
      "https://caio.certiprof.com/ai-governance-invitation",
    );
    expect(legacyRedirect("ai-agent-manager-access.vercel.app", "/ai-governance-invitation", "")).toBeNull();
    expect(legacyRedirect("caio.certiprof.com", "/ai-governance-invitation", "")).toBeNull();
  });
});

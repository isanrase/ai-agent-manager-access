import { beforeEach, describe, expect, it } from "vitest";

import { resetAllowlist } from "@/lib/allowlist";
import { handleAllowlist } from "@/lib/handle-allowlist";
import { handleCheck } from "@/lib/handle-check";
import { resetRateLimit } from "@/lib/rate-limit";

const checkout = {
  en: "https://example.com/cart/en",
  es: "https://example.com/cart/es",
  pt: "https://example.com/cart/pt",
};

function postCheck(body: unknown, ip = "203.0.113.10") {
  return handleCheck(
    new Request("https://agent.ismaelramirez.com/api/check", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-forwarded-for": ip,
      },
      body: JSON.stringify(body),
    }),
  );
}

beforeEach(() => {
  resetRateLimit();
  resetAllowlist();
  process.env.FOLLOW_CHECK_MODE = "mock";
  process.env.MOCK_FOLLOWERS = "maria_ai";
  process.env.MOCK_MISSING = "notfound,ghost,missing";
  process.env.RATE_LIMIT_PER_MINUTE = "20";
  process.env.CHECKOUT_URL_EN = checkout.en;
  process.env.CHECKOUT_URL_ES = checkout.es;
  process.env.CHECKOUT_URL_PT = checkout.pt;
  delete process.env.X_BEARER_TOKEN;
  delete process.env.ALLOWLIST_SYNC_SECRET;
});

describe("POST /api/check", () => {
  it("unlocks a mock follower and withholds checkout links otherwise", async () => {
    const unlocked = await postCheck({ username: "https://x.com/Maria_AI" });
    const unlockedBody = await unlocked.json();
    expect(unlocked.status).toBe(200);
    expect(unlockedBody.checkout).toEqual(checkout);
    expect(unlocked.headers.get("cache-control")).toContain("no-store");

    const denied = await postCheck({ username: "@stranger" }, "203.0.113.11");
    const deniedBody = await denied.json();
    expect(deniedBody).toEqual({
      status: "not_following",
      username: "stranger",
      throttled: false,
    });
    expect(JSON.stringify(deniedBody)).not.toContain("example.com");

    const missing = await postCheck({ username: "notfound" }, "203.0.113.12");
    expect(missing.status).toBe(404);
    expect(await missing.json()).toMatchObject({ status: "not_found" });

    const invalid = await postCheck({ username: "not a user" }, "203.0.113.13");
    expect(invalid.status).toBe(400);
  });

  it("falls back to mock when x_api is selected without a token", async () => {
    process.env.FOLLOW_CHECK_MODE = "x_api";
    const response = await postCheck({ username: "maria_ai" }, "203.0.113.20");
    expect((await response.json()).status).toBe("following");
  });

  it("rate limits repeated checks", async () => {
    process.env.RATE_LIMIT_PER_MINUTE = "2";
    expect((await postCheck({ username: "maria_ai" }, "198.51.100.4")).status).toBe(200);
    expect((await postCheck({ username: "maria_ai" }, "198.51.100.4")).status).toBe(200);
    const limited = await postCheck({ username: "maria_ai" }, "198.51.100.4");
    expect(limited.status).toBe(429);
    expect(JSON.stringify(await limited.json())).not.toContain("example.com");
  });
});

describe("POST /api/allowlist", () => {
  it("requires the sync secret and then recognizes the pushed username", async () => {
    process.env.FOLLOW_CHECK_MODE = "allowlist";
    process.env.ALLOWLIST_SYNC_SECRET = "sync-secret";

    const denied = await handleAllowlist(
      new Request("https://agent.ismaelramirez.com/api/allowlist", {
        method: "POST",
        headers: { authorization: "Bearer wrong", "x-forwarded-for": "203.0.113.30" },
        body: JSON.stringify({ usernames: ["ada"] }),
      }),
    );
    expect(denied.status).toBe(401);

    const accepted = await handleAllowlist(
      new Request("https://agent.ismaelramirez.com/api/allowlist", {
        method: "POST",
        headers: {
          authorization: "Bearer sync-secret",
          "x-forwarded-for": "203.0.113.31",
        },
        body: JSON.stringify({ usernames: ["@Ada_Lovelace"] }),
      }),
    );
    expect(accepted.status).toBe(200);

    const follower = await postCheck({ username: "ada_lovelace" }, "203.0.113.32");
    expect((await follower.json()).status).toBe("following");
    const stranger = await postCheck({ username: "someone_else" }, "203.0.113.33");
    expect((await stranger.json()).status).toBe("not_following");
  });
});

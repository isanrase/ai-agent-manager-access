import { describe, expect, it } from "vitest";

import { TARGET_USER_ID } from "@/lib/brand";
import {
  FollowerListTooLargeError,
  fetchAllFollowers,
  fetchUserByUsername,
  XApiError,
} from "@/lib/x-api";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("X API follower pagination", () => {
  it("walks every page with max_results=1000 before caching the full list", async () => {
    const calls: URL[] = [];
    const fetchImpl: typeof fetch = async (input, init) => {
      const url = new URL(String(input));
      calls.push(url);
      const headers = new Headers(init?.headers);
      expect(headers.get("authorization")).toBe("Bearer test-token");
      expect(init?.redirect).toBe("manual");
      expect(url.searchParams.get("max_results")).toBe("1000");
      expect(url.pathname).toBe(`/2/users/${TARGET_USER_ID}/followers`);
      if (!url.searchParams.get("pagination_token")) {
        return jsonResponse({
          data: [{ id: "1", username: "EarlyUser" }],
          meta: { next_token: "PAGE2" },
        });
      }
      expect(url.searchParams.get("pagination_token")).toBe("PAGE2");
      return jsonResponse({
        data: [{ id: "2", username: "LaterUser" }],
        meta: { result_count: 1 },
      });
    };

    const snapshot = await fetchAllFollowers({
      fetchImpl,
      token: "test-token",
      now: 50,
      maxPages: 5,
      userId: TARGET_USER_ID,
    });

    expect(calls).toHaveLength(2);
    expect(snapshot).toMatchObject({
      ids: ["1", "2"],
      usernames: ["earlyuser", "lateruser"],
      fetchedAt: 50,
      complete: true,
      pages: 2,
    });
  });

  it("refuses a truncated list instead of caching a partial one", async () => {
    const fetchImpl: typeof fetch = async () =>
      jsonResponse({
        data: [{ id: "1", username: "a" }],
        meta: { next_token: "MORE" },
      });
    await expect(
      fetchAllFollowers({ fetchImpl, token: "test-token", maxPages: 1, now: 1 }),
    ).rejects.toBeInstanceOf(FollowerListTooLargeError);
  });

  it("treats a missing account as not found and a redirect as unavailable", async () => {
    const missing = await fetchUserByUsername("ghost", {
      token: "test-token",
      fetchImpl: async () => jsonResponse({ title: "Not Found" }, 404),
    });
    expect(missing).toEqual({ found: false });

    const found = await fetchUserByUsername("xIsmaelRamirez", {
      token: "test-token",
      fetchImpl: async () =>
        jsonResponse({
          data: { id: "29213581", name: "Ismael Ramírez", username: "xIsmaelRamirez" },
        }),
    });
    expect(found).toMatchObject({ found: true, id: "29213581" });

    await expect(
      fetchUserByUsername("ada", {
        token: "test-token",
        fetchImpl: async () => new Response(null, { status: 302, headers: { location: "https://evil.test" } }),
      }),
    ).rejects.toBeInstanceOf(XApiError);
  });
});

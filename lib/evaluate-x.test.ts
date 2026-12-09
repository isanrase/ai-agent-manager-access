import { describe, expect, it } from "vitest";

import { evaluateXFollow } from "@/lib/evaluate-x";
import type { FollowerSnapshot, LoadedSnapshot, XUserRecord } from "@/lib/types";

const checkout = {
  en: "https://example.com/cart/en",
  es: "https://example.com/cart/es",
  pt: "https://example.com/cart/pt",
};

function loaded(overrides?: Partial<LoadedSnapshot>): LoadedSnapshot {
  const snapshot: FollowerSnapshot = {
    ids: ["7"],
    usernames: ["maria_ai"],
    fetchedAt: 1,
    complete: true,
    pages: 1,
  };
  return { snapshot, throttled: false, refreshFailed: false, ...overrides };
}

describe("evaluateXFollow", () => {
  it("returns checkout links only when the account follows", async () => {
    let checkouts = 0;
    const user: XUserRecord = {
      found: true,
      id: "7",
      username: "maria_ai",
      name: "Maria",
    };
    const following = await evaluateXFollow({
      username: "maria_ai",
      force: false,
      resolveUser: async () => user,
      loadFollowers: async () => loaded(),
      checkout: () => {
        checkouts += 1;
        return checkout;
      },
    });
    expect(following.status).toBe("following");
    if (following.status === "following") expect(following.checkout).toBe(checkout);

    const absent = await evaluateXFollow({
      username: "ada",
      force: true,
      resolveUser: async () => ({ found: true, id: "9", username: "ada", name: null }),
      loadFollowers: async () => loaded({ throttled: true }),
      checkout: () => {
        checkouts += 1;
        return checkout;
      },
    });
    expect(absent).toEqual({ status: "not_following", username: "ada", throttled: true });
    expect(JSON.stringify(absent)).not.toContain("example.com");
    expect(checkouts).toBe(1);
  });

  it("distinguishes a missing account, an outage, and a failed refresh", async () => {
    const notFound = await evaluateXFollow({
      username: "ghost",
      force: false,
      resolveUser: async () => ({ found: false }),
      loadFollowers: async () => loaded(),
      checkout: () => checkout,
    });
    expect(notFound.status).toBe("not_found");

    const down = await evaluateXFollow({
      username: "ada",
      force: false,
      resolveUser: async () => {
        throw new Error("x down");
      },
      loadFollowers: async () => loaded(),
      checkout: () => checkout,
    });
    expect(down.status).toBe("unavailable");

    const refreshFailed = await evaluateXFollow({
      username: "ada",
      force: true,
      resolveUser: async () => ({ found: true, id: "9", username: "ada", name: null }),
      loadFollowers: async () => loaded({ refreshFailed: true }),
      checkout: () => checkout,
    });
    expect(refreshFailed.status).toBe("unavailable");
  });

  it("re-checks with a forced refresh before telling a new follower they are not following", async () => {
    const calls: boolean[] = [];
    const result = await evaluateXFollow({
      username: "newbie",
      force: false,
      resolveUser: async () => ({ found: true, id: "42", username: "newbie", name: null }),
      loadFollowers: async (force) => {
        calls.push(force);
        return force
          ? loaded({
              snapshot: { ids: ["7", "42"], usernames: ["maria_ai", "newbie"], fetchedAt: 2, complete: true, pages: 1 },
            })
          : loaded();
      },
      checkout: () => checkout,
    });
    expect(calls).toEqual([false, true]);
    expect(result.status).toBe("following");
  });

  it("still says not following (not unavailable) when the auto re-check fails", async () => {
    const result = await evaluateXFollow({
      username: "ada",
      force: false,
      resolveUser: async () => ({ found: true, id: "9", username: "ada", name: null }),
      loadFollowers: async (force) => {
        if (force) throw new Error("x down");
        return loaded();
      },
      checkout: () => checkout,
    });
    expect(result.status).toBe("not_following");
  });
});

import { describe, expect, it } from "vitest";

import {
  loadSnapshotFromLoader,
  loadSnapshotFromStore,
  type SnapshotStore,
} from "@/lib/snapshot-cache";
import type { FollowerSnapshot } from "@/lib/types";

const TTL = 600_000;
const FORCE = 60_000;

function snapshot(fetchedAt: number, username = "maria_ai"): FollowerSnapshot {
  return {
    ids: ["7"],
    usernames: [username],
    fetchedAt,
    complete: true,
    pages: 1,
  };
}

function memoryStore(initial?: FollowerSnapshot): SnapshotStore & { current: () => FollowerSnapshot | null } {
  let value = initial ?? null;
  return {
    async get() {
      return value;
    },
    async set(snapshot) {
      value = snapshot;
    },
    current: () => value,
  };
}

describe("follower snapshot cache", () => {
  it("fetches on a miss and then serves the cached list inside the TTL", async () => {
    const store = memoryStore();
    let calls = 0;
    const first = await loadSnapshotFromStore({
      force: false,
      now: 0,
      ttlMs: TTL,
      forceMs: FORCE,
      store,
      fetchFull: async () => {
        calls += 1;
        return snapshot(0);
      },
    });
    const second = await loadSnapshotFromStore({
      force: false,
      now: 10_000,
      ttlMs: TTL,
      forceMs: FORCE,
      store,
      fetchFull: async () => {
        calls += 1;
        return snapshot(10_000);
      },
    });
    expect(first.snapshot.fetchedAt).toBe(0);
    expect(second.snapshot.fetchedAt).toBe(0);
    expect(calls).toBe(1);
  });

  it("forces a refresh only after the minimum interval", async () => {
    const store = memoryStore(snapshot(0));
    let calls = 0;
    const throttled = await loadSnapshotFromStore({
      force: true,
      now: 30_000,
      ttlMs: TTL,
      forceMs: FORCE,
      store,
      fetchFull: async () => {
        calls += 1;
        return snapshot(30_000);
      },
    });
    const refreshed = await loadSnapshotFromStore({
      force: true,
      now: 70_000,
      ttlMs: TTL,
      forceMs: FORCE,
      store,
      fetchFull: async () => {
        calls += 1;
        return snapshot(70_000, "new_follower");
      },
    });
    expect(throttled.throttled).toBe(true);
    expect(throttled.snapshot.usernames).toEqual(["maria_ai"]);
    expect(refreshed.throttled).toBe(false);
    expect(refreshed.snapshot.usernames).toEqual(["new_follower"]);
    expect(calls).toBe(1);
  });

  it("refreshes a normal check after the TTL and keeps a stale copy if X fails", async () => {
    const store = memoryStore(snapshot(0));
    const expired = await loadSnapshotFromStore({
      force: false,
      now: 700_000,
      ttlMs: TTL,
      forceMs: FORCE,
      store,
      fetchFull: async () => snapshot(700_000),
    });
    expect(expired.snapshot.fetchedAt).toBe(700_000);

    const stale = await loadSnapshotFromStore({
      force: true,
      now: 800_000,
      ttlMs: TTL,
      forceMs: FORCE,
      store,
      fetchFull: async () => {
        throw new Error("down");
      },
    });
    expect(stale.refreshFailed).toBe(true);
    expect(stale.snapshot.fetchedAt).toBe(700_000);
  });

  it("shares a forced refresh slot and does not bill again inside that window", async () => {
    const calls: string[] = [];
    const load = async (slot: string) => {
      calls.push(slot);
      return snapshot(slot === "base" ? 0 : 90_000);
    };
    const first = await loadSnapshotFromLoader({
      force: true,
      now: 90_000,
      ttlMs: TTL,
      forceMs: FORCE,
      hot: null,
      load,
    });
    const second = await loadSnapshotFromLoader({
      force: true,
      now: 100_000,
      ttlMs: TTL,
      forceMs: FORCE,
      hot: first.hot,
      load,
    });
    expect(first.snapshot.fetchedAt).toBe(90_000);
    expect(second.throttled).toBe(true);
    expect(calls).toEqual(["base", "f1"]);
  });

  it("marks a forced refresh as throttled when the shared slot was filled before this request", async () => {
    const load = async (slot: string) => snapshot(slot === "base" ? 0 : 90_000);
    const reused = await loadSnapshotFromLoader({
      force: true,
      now: 100_000,
      ttlMs: TTL,
      forceMs: FORCE,
      hot: null,
      load,
    });
    expect(reused.throttled).toBe(true);
  });
});

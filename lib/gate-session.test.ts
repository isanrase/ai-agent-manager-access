import { describe, expect, it } from "vitest";

import {
  GATE_STORAGE_KEY,
  clearGate,
  readGate,
  retryFollowCheck,
  writeGate,
  type StoredGate,
} from "@/lib/gate-session";

function memory() {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value);
    },
    removeItem: (key: string) => {
      data.delete(key);
    },
  };
}

describe("gate session", () => {
  it("stores the username and language when verification starts", () => {
    const storage = memory();
    const gate: StoredGate = { username: "newbie", lang: "es", pendingFollow: false };
    writeGate(storage, gate);
    expect(storage.getItem(GATE_STORAGE_KEY)).toContain("newbie");
    expect(readGate(storage)).toEqual(gate);
  });

  it("marks a pending follow without dropping the saved username", () => {
    const storage = memory();
    writeGate(storage, { username: "newbie", lang: "pt", pendingFollow: false });
    const current = readGate(storage);
    writeGate(storage, { ...current!, pendingFollow: true });
    expect(readGate(storage)).toEqual({
      username: "newbie",
      lang: "pt",
      pendingFollow: true,
    });
  });

  it("ignores corrupt storage and can clear it", () => {
    const storage = memory();
    storage.setItem(GATE_STORAGE_KEY, "{");
    expect(readGate(storage)).toBeNull();
    writeGate(storage, { username: "ada", lang: "en", pendingFollow: true });
    clearGate(storage);
    expect(readGate(storage)).toBeNull();
  });
});

describe("retryFollowCheck", () => {
  it("retries across the delays and stops when the account is following", async () => {
    const sleeps: number[] = [];
    let calls = 0;
    const result = await retryFollowCheck({
      delays: [0, 5_000, 10_000],
      sleep: async (ms) => {
        sleeps.push(ms);
      },
      cancelled: () => false,
      check: async () => {
        calls += 1;
        return calls < 3 ? { kind: "not_following" as const } : { kind: "following" as const };
      },
    });
    expect(calls).toBe(3);
    expect(sleeps).toEqual([5_000, 5_000]);
    expect(result.kind).toBe("following");
  });

  it("gives up as not following after the last attempt", async () => {
    let calls = 0;
    const result = await retryFollowCheck({
      delays: [0, 20_000],
      sleep: async () => {},
      cancelled: () => false,
      check: async () => {
        calls += 1;
        return { kind: "not_following" as const, throttled: calls > 1 };
      },
    });
    expect(calls).toBe(2);
    expect(result).toEqual({ kind: "not_following", throttled: true });
  });

  it("stops retrying when the check cannot continue", async () => {
    let calls = 0;
    const result = await retryFollowCheck({
      delays: [0, 5_000, 10_000],
      sleep: async () => {},
      cancelled: () => false,
      check: async () => {
        calls += 1;
        return { kind: "stop" as const };
      },
    });
    expect(calls).toBe(1);
    expect(result.kind).toBe("stop");
  });

  it("does not check again after cancellation", async () => {
    let calls = 0;
    const result = await retryFollowCheck({
      delays: [0, 5_000],
      sleep: async () => {},
      cancelled: () => calls > 0,
      check: async () => {
        calls += 1;
        return { kind: "not_following" as const };
      },
    });
    expect(calls).toBe(1);
    expect(result.kind).toBe("cancelled");
  });
});

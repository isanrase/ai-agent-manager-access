import "server-only";

import { parseUsername } from "@/lib/username";
import { followerTtlSeconds } from "@/lib/mode";
import { redisConfig, redisGetAllowlist, redisSetAllowlist } from "@/lib/redis";

export type Allowlist = {
  usernames: Set<string>;
  ids: Set<string>;
  fetchedAt: number;
};

let memory: Allowlist | null = null;

export function resetAllowlist(): void {
  memory = null;
}

export function normalizeAllowlist(payload: unknown, now = Date.now()): Allowlist {
  const usernames = new Set<string>();
  const ids = new Set<string>();

  const takeUsername = (value: unknown) => {
    if (typeof value !== "string") return;
    const parsed = parseUsername(value);
    if (parsed.ok) usernames.add(parsed.username.toLowerCase());
  };
  const takeId = (value: unknown) => {
    if (typeof value === "number" && Number.isFinite(value)) ids.add(String(value));
    if (typeof value === "string" && /^\d{1,30}$/.test(value)) ids.add(value);
  };

  if (Array.isArray(payload)) {
    for (const entry of payload) takeUsername(entry);
  } else if (payload && typeof payload === "object") {
    const record = payload as {
      usernames?: unknown;
      ids?: unknown;
      users?: unknown;
    };
    if (Array.isArray(record.usernames)) record.usernames.forEach(takeUsername);
    if (Array.isArray(record.users)) record.users.forEach(takeUsername);
    if (Array.isArray(record.ids)) record.ids.forEach(takeId);
  }

  return { usernames, ids, fetchedAt: now };
}

export async function replaceAllowlist(payload: unknown): Promise<Allowlist> {
  const list = normalizeAllowlist(payload);
  if (list.usernames.size === 0 && list.ids.size === 0) {
    throw new Error("Allowlist payload has no usernames or ids");
  }
  memory = list;
  if (redisConfig()) {
    const ttl = Math.max(followerTtlSeconds() * 3, 600);
    await redisSetAllowlist(
      {
        usernames: [...list.usernames],
        ids: [...list.ids],
        fetchedAt: list.fetchedAt,
      },
      ttl,
    );
  }
  return list;
}

async function fetchAllowlistUrl(url: string): Promise<Allowlist> {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error("FOLLOWERS_ALLOWLIST_URL is invalid");
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error("FOLLOWERS_ALLOWLIST_URL must be http(s)");
  }
  const response = await fetch(parsed, { cache: "no-store", redirect: "manual" });
  if (response.status >= 300 && response.status < 400) {
    throw new Error("Allowlist URL redirected");
  }
  if (!response.ok) throw new Error(`Allowlist URL returned ${response.status}`);
  const text = await response.text();
  if (text.length > 2_000_000) throw new Error("Allowlist payload is too large");
  return normalizeAllowlist(JSON.parse(text));
}

export async function readAllowlist(): Promise<Allowlist> {
  const ttlMs = followerTtlSeconds() * 1000;
  if (memory && Date.now() - memory.fetchedAt < ttlMs) return memory;

  if (redisConfig()) {
    const remote = await redisGetAllowlist();
    if (remote) {
      const list = normalizeAllowlist(remote);
      const fetchedAt =
        remote &&
        typeof remote === "object" &&
        typeof (remote as { fetchedAt?: unknown }).fetchedAt === "number"
          ? (remote as { fetchedAt: number }).fetchedAt
          : list.fetchedAt;
      memory = { ...list, fetchedAt };
      if (Date.now() - memory.fetchedAt < ttlMs) return memory;
    }
  }

  const url = process.env.FOLLOWERS_ALLOWLIST_URL?.trim();
  if (url) {
    memory = await fetchAllowlistUrl(url);
    if (redisConfig()) {
      await redisSetAllowlist(
        {
          usernames: [...memory.usernames],
          ids: [...memory.ids],
          fetchedAt: memory.fetchedAt,
        },
        Math.max(followerTtlSeconds() * 3, 600),
      );
    }
    return memory;
  }

  if (memory && (memory.usernames.size > 0 || memory.ids.size > 0)) return memory;
  throw new Error("Follower allowlist is empty");
}

export function allowlistHas(
  list: Allowlist,
  user: { username: string; id?: string },
): boolean {
  if (list.usernames.has(user.username.toLowerCase())) return true;
  if (user.id && list.ids.has(user.id)) return true;
  return false;
}

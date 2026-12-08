import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import { checkoutUrls } from "@/lib/checkout.server";
import { evaluateXFollow } from "@/lib/evaluate-x";
import { followerTtlSeconds, forceRefreshSeconds } from "@/lib/mode";
import {
  redisConfig,
  redisGetSnapshot,
  redisSetSnapshot,
} from "@/lib/redis";
import {
  loadSnapshotFromLoader,
  loadSnapshotFromStore,
} from "@/lib/snapshot-cache";
import type { FollowerSnapshot, LoadedSnapshot, PublicCheck, XUserRecord } from "@/lib/types";
import { fetchAllFollowers, fetchUserByUsername } from "@/lib/x-api";

let hot: FollowerSnapshot | null = null;
let followerFlight: Promise<FollowerSnapshot> | null = null;
const slotFlights = new Map<string, Promise<FollowerSnapshot>>();
const userCache = new Map<string, { exp: number; value: XUserRecord }>();

export function resetXApiCache(): void {
  hot = null;
  followerFlight = null;
  slotFlights.clear();
  userCache.clear();
}

async function cachedFollowers(slot: string): Promise<FollowerSnapshot> {
  "use cache: remote";
  const ttl = followerTtlSeconds();
  cacheLife({ stale: 30, revalidate: ttl, expire: ttl + 120 });
  cacheTag("x-followers");
  cacheTag(`x-followers:${slot}`);
  return fetchAllFollowers();
}

async function cachedUser(username: string): Promise<XUserRecord> {
  "use cache: remote";
  const ttl = followerTtlSeconds();
  cacheLife({ stale: 30, revalidate: ttl, expire: ttl + 120 });
  cacheTag("x-user");
  return fetchUserByUsername(username);
}

function loadSlot(slot: string): Promise<FollowerSnapshot> {
  const existing = slotFlights.get(slot);
  if (existing) return existing;
  const pending = cachedFollowers(slot).finally(() => {
    slotFlights.delete(slot);
  });
  slotFlights.set(slot, pending);
  return pending;
}

function fetchFollowersOnce(): Promise<FollowerSnapshot> {
  if (!followerFlight) {
    followerFlight = fetchAllFollowers().finally(() => {
      followerFlight = null;
    });
  }
  return followerFlight;
}

async function resolveUser(username: string): Promise<XUserRecord> {
  const key = username.toLowerCase();
  const cached = userCache.get(key);
  if (cached && cached.exp > Date.now()) return cached.value;
  const value = await cachedUser(key);
  userCache.set(key, {
    value,
    exp: Date.now() + followerTtlSeconds() * 1000,
  });
  return value;
}

export async function loadFollowers(force: boolean): Promise<LoadedSnapshot> {
  const ttlMs = followerTtlSeconds() * 1000;
  const forceMs = forceRefreshSeconds() * 1000;
  const now = Date.now();

  if (redisConfig()) {
    const loaded = await loadSnapshotFromStore({
      force,
      now,
      ttlMs,
      forceMs,
      store: { get: redisGetSnapshot, set: redisSetSnapshot },
      fetchFull: fetchFollowersOnce,
    });
    hot = loaded.snapshot;
    return loaded;
  }

  const loaded = await loadSnapshotFromLoader({
    force,
    now,
    ttlMs,
    forceMs,
    hot,
    load: loadSlot,
  });
  hot = loaded.hot;
  return loaded;
}

export function checkWithXApi(username: string, force: boolean): Promise<PublicCheck> {
  return evaluateXFollow({
    username,
    force,
    resolveUser,
    loadFollowers,
    checkout: checkoutUrls,
  });
}

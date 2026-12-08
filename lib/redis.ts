import "server-only";

import { isFollowerSnapshot } from "@/lib/snapshot-cache";
import type { FollowerSnapshot } from "@/lib/types";

export function redisConfig(env: NodeJS.ProcessEnv = process.env): {
  url: string;
  token: string;
} | null {
  const url = (env.UPSTASH_REDIS_REST_URL || env.KV_REST_API_URL || "").trim();
  const token = (env.UPSTASH_REDIS_REST_TOKEN || env.KV_REST_API_TOKEN || "").trim();
  if (!url || !token) return null;
  return { url: url.replace(/\/$/, ""), token };
}

export async function redisCommand(command: (string | number)[]): Promise<unknown> {
  const config = redisConfig();
  if (!config) throw new Error("Redis is not configured");
  const response = await fetch(config.url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(command),
    cache: "no-store",
    redirect: "manual",
  });
  if (response.status >= 300 && response.status < 400) {
    throw new Error("Redis redirect refused");
  }
  if (!response.ok) throw new Error(`Redis request failed (${response.status})`);
  const payload = (await response.json()) as { result?: unknown };
  return payload.result;
}

const FOLLOWERS_KEY = "followgate:v1:followers";
const ALLOWLIST_KEY = "followgate:v1:allowlist";

export async function redisGetSnapshot(): Promise<FollowerSnapshot | null> {
  const raw = await redisCommand(["GET", FOLLOWERS_KEY]);
  if (typeof raw !== "string") return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    return isFollowerSnapshot(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export async function redisSetSnapshot(
  snapshot: FollowerSnapshot,
  ttlSeconds: number,
): Promise<void> {
  await redisCommand(["SET", FOLLOWERS_KEY, JSON.stringify(snapshot), "EX", ttlSeconds]);
}

export async function redisGetAllowlist(): Promise<unknown | null> {
  const raw = await redisCommand(["GET", ALLOWLIST_KEY]);
  if (typeof raw !== "string") return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export async function redisSetAllowlist(value: unknown, ttlSeconds: number): Promise<void> {
  await redisCommand(["SET", ALLOWLIST_KEY, JSON.stringify(value), "EX", ttlSeconds]);
}

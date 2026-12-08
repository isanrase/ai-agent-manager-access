import "server-only";

export type FollowMode = "x_api" | "allowlist" | "mock";

type Env = Record<string, string | undefined>;

export function resolveMode(env: Env = process.env): {
  mode: FollowMode;
  fallback: string | null;
} {
  const requested = env.FOLLOW_CHECK_MODE?.trim().toLowerCase() ?? "";
  const hasToken = Boolean(env.X_BEARER_TOKEN?.trim());

  if (!requested) {
    return hasToken
      ? { mode: "x_api", fallback: null }
      : {
          mode: "mock",
          fallback: "FOLLOW_CHECK_MODE is not set and X_BEARER_TOKEN is missing",
        };
  }

  if (requested === "mock") return { mode: "mock", fallback: null };
  if (requested === "allowlist") return { mode: "allowlist", fallback: null };
  if (requested === "x_api") {
    if (!hasToken) {
      return {
        mode: "mock",
        fallback: "FOLLOW_CHECK_MODE=x_api but X_BEARER_TOKEN is missing",
      };
    }
    return { mode: "x_api", fallback: null };
  }

  const fallback = `Unknown FOLLOW_CHECK_MODE "${requested}"`;
  return hasToken
    ? { mode: "x_api", fallback }
    : { mode: "mock", fallback };
}

function clampedInt(
  raw: string | undefined,
  fallback: number,
  min: number,
  max: number,
): number {
  if (raw === undefined || raw.trim() === "") return fallback;
  const value = Number(raw);
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.floor(value)));
}

export function followerTtlSeconds(env: Env = process.env): number {
  return clampedInt(env.FOLLOW_CACHE_TTL_SECONDS, 600, 30, 86_400);
}

export function forceRefreshSeconds(env: Env = process.env): number {
  return clampedInt(env.FOLLOW_FORCE_REFRESH_SECONDS, 60, 15, 3_600);
}

export function followerMaxPages(env: Env = process.env): number {
  return clampedInt(env.X_FOLLOWERS_MAX_PAGES, 10, 1, 50);
}

export function rateLimitPerMinute(env: Env = process.env): number {
  return clampedInt(env.RATE_LIMIT_PER_MINUTE, 12, 1, 1_000);
}

export function previewUsername(env: Env = process.env): string {
  const first = (env.MOCK_FOLLOWERS ?? "maria_ai")
    .split(",")
    .map((part) => part.trim().replace(/^@+/, ""))
    .find(Boolean);
  return first || "maria_ai";
}

function csvSet(raw: string | undefined, fallback: string): Set<string> {
  const source = raw === undefined ? fallback : raw;
  return new Set(
    source
      .split(",")
      .map((part) => part.trim().replace(/^@+/, "").toLowerCase())
      .filter(Boolean),
  );
}

export function mockFollowerSet(env: Env = process.env): Set<string> {
  return csvSet(env.MOCK_FOLLOWERS, "maria_ai");
}

export function mockMissingSet(env: Env = process.env): Set<string> {
  return csvSet(env.MOCK_MISSING, "notfound,ghost,missing");
}

export function mockUnavailableSet(env: Env = process.env): Set<string> {
  return csvSet(env.MOCK_UNAVAILABLE, "unavailable,xdown");
}

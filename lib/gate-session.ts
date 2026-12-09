export const GATE_STORAGE_KEY = "aim-follow-gate";

export type GateLang = "en" | "es" | "pt";

/** Immediate check, then a few more across about 20 seconds. */
export const RETURN_RETRY_DELAYS_MS = [0, 5_000, 10_000, 15_000, 20_000] as const;

export type StoredGate = {
  username: string;
  lang: GateLang;
  pendingFollow: boolean;
};

type StorageLike = {
  getItem: (key: string) => string | null;
  setItem?: (key: string, value: string) => void;
  removeItem?: (key: string) => void;
};

function isLang(value: unknown): value is GateLang {
  return value === "en" || value === "es" || value === "pt";
}

export function readGate(storage: StorageLike | null | undefined): StoredGate | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(GATE_STORAGE_KEY);
    if (!raw) return null;
    const body: unknown = JSON.parse(raw);
    if (!body || typeof body !== "object") return null;
    const record = body as { username?: unknown; lang?: unknown; pendingFollow?: unknown };
    if (typeof record.username !== "string" || record.username.trim() === "") return null;
    if (!isLang(record.lang)) return null;
    return {
      username: record.username,
      lang: record.lang,
      pendingFollow: record.pendingFollow === true,
    };
  } catch {
    return null;
  }
}

export function writeGate(storage: StorageLike | null | undefined, gate: StoredGate): void {
  storage?.setItem?.(GATE_STORAGE_KEY, JSON.stringify(gate));
}

export function clearGate(storage: StorageLike | null | undefined): void {
  storage?.removeItem?.(GATE_STORAGE_KEY);
}

export type FollowAttempt =
  | { kind: "following" }
  | { kind: "not_following" }
  | { kind: "stop" };

/**
 * Re-check a few times so a follow that lands a few seconds late still unlocks.
 * `delays` are absolute offsets from the start of the loop.
 */
export async function retryFollowCheck<T extends FollowAttempt>(options: {
  delays: readonly number[];
  check: () => Promise<T>;
  sleep: (ms: number) => Promise<void>;
  cancelled: () => boolean;
}): Promise<T | { kind: "cancelled" }> {
  let lastNotFollowing: T | null = null;
  let previous = 0;
  for (const delay of options.delays) {
    const wait = Math.max(0, delay - previous);
    previous = delay;
    if (wait > 0) await options.sleep(wait);
    if (options.cancelled()) return { kind: "cancelled" };
    const attempt = await options.check();
    if (options.cancelled()) return { kind: "cancelled" };
    if (attempt.kind === "following" || attempt.kind === "stop") return attempt;
    lastNotFollowing = attempt;
  }
  if (lastNotFollowing) return lastNotFollowing;
  return { kind: "cancelled" };
}

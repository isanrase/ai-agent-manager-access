import type { FollowerSnapshot, LoadedSnapshot } from "@/lib/types";

export type SnapshotStore = {
  get: () => Promise<FollowerSnapshot | null>;
  set: (snapshot: FollowerSnapshot, ttlSeconds: number) => Promise<void>;
};

export function isFollowerSnapshot(value: unknown): value is FollowerSnapshot {
  if (!value || typeof value !== "object") return false;
  const snapshot = value as FollowerSnapshot;
  return (
    Array.isArray(snapshot.ids) &&
    snapshot.ids.every((id) => typeof id === "string") &&
    Array.isArray(snapshot.usernames) &&
    snapshot.usernames.every((name) => typeof name === "string") &&
    typeof snapshot.fetchedAt === "number" &&
    typeof snapshot.complete === "boolean" &&
    typeof snapshot.pages === "number"
  );
}

/**
 * Shared follower list with a TTL and a sliding forced refresh.
 * A forced refresh (the "check again" button) hits the network only when the
 * cached list is older than `forceMs`.
 */
export async function loadSnapshotFromStore(options: {
  force: boolean;
  now: number;
  ttlMs: number;
  forceMs: number;
  store: SnapshotStore;
  fetchFull: () => Promise<FollowerSnapshot>;
}): Promise<LoadedSnapshot> {
  const cached = await options.store.get();
  const age = cached ? options.now - cached.fetchedAt : Number.POSITIVE_INFINITY;
  const withinTtl = Boolean(cached) && age < options.ttlMs;

  if (cached && !options.force && withinTtl) {
    return { snapshot: cached, throttled: false, refreshFailed: false };
  }
  if (cached && options.force && age < options.forceMs) {
    return { snapshot: cached, throttled: true, refreshFailed: false };
  }

  try {
    const snapshot = await options.fetchFull();
    const ttlSeconds = Math.max(60, Math.ceil((options.ttlMs * 3) / 1000));
    await options.store.set(snapshot, ttlSeconds);
    return { snapshot, throttled: false, refreshFailed: false };
  } catch (error) {
    if (cached) {
      return {
        snapshot: cached,
        throttled: false,
        refreshFailed: options.force,
      };
    }
    throw error;
  }
}

/**
 * Vercel remote-cache loader. `load('base')` is the TTL copy.
 * `load('f<bucket>')` is a forced refresh, one bucket per force window,
 * so every instance shares at most one billed refresh per window.
 */
export async function loadSnapshotFromLoader(options: {
  force: boolean;
  now: number;
  ttlMs: number;
  forceMs: number;
  hot: FollowerSnapshot | null;
  load: (slot: string) => Promise<FollowerSnapshot>;
}): Promise<LoadedSnapshot & { hot: FollowerSnapshot }> {
  const hotAge = options.hot
    ? options.now - options.hot.fetchedAt
    : Number.POSITIVE_INFINITY;
  if (
    options.hot &&
    hotAge < options.ttlMs &&
    (!options.force || hotAge < options.forceMs)
  ) {
    return {
      snapshot: options.hot,
      throttled: Boolean(options.force) && hotAge < options.forceMs,
      refreshFailed: false,
      hot: options.hot,
    };
  }

  let base: FollowerSnapshot;
  try {
    base = await options.load("base");
  } catch (error) {
    if (options.hot) {
      return {
        snapshot: options.hot,
        throttled: false,
        refreshFailed: options.force,
        hot: options.hot,
      };
    }
    throw error;
  }

  const age = options.now - base.fetchedAt;
  if (!options.force || age < options.forceMs) {
    return {
      snapshot: base,
      throttled: Boolean(options.force) && age < options.forceMs,
      refreshFailed: false,
      hot: base,
    };
  }

  const slot = `f${Math.floor(options.now / options.forceMs)}`;
  try {
    const fresh = await options.load(slot);
    // The slot is shared for the whole force window. If it was filled before
    // this request started, it may predate the user's follow, so say so.
    const reused = fresh.fetchedAt < options.now;
    return { snapshot: fresh, throttled: reused, refreshFailed: false, hot: fresh };
  } catch {
    return { snapshot: base, throttled: false, refreshFailed: true, hot: base };
  }
}

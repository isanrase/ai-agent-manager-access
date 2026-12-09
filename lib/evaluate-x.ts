import { snapshotHasUser } from "@/lib/x-api";
import type { ExamLang, LoadedSnapshot, PublicCheck, XUserRecord } from "@/lib/types";

export async function evaluateXFollow(options: {
  username: string;
  force: boolean;
  resolveUser: (username: string) => Promise<XUserRecord>;
  loadFollowers: (force: boolean) => Promise<LoadedSnapshot>;
  checkout: () => Record<ExamLang, string> | null;
}): Promise<PublicCheck> {
  let user: XUserRecord;
  try {
    user = await options.resolveUser(options.username);
  } catch {
    return { status: "unavailable" };
  }
  if (!user.found) return { status: "not_found", username: options.username };

  let loaded: LoadedSnapshot;
  try {
    loaded = await options.loadFollowers(options.force);
  } catch {
    return { status: "unavailable" };
  }

  let follows = snapshotHasUser(loaded.snapshot, user);

  // A normal check reads the cached follower list (up to the TTL old). Someone
  // who followed in the last few minutes is missing from it, so before telling
  // them "not following" re-check once with a forced refresh. The loader still
  // bills at most one refresh per force window, so this adds no new cost cap.
  if (!follows && !options.force) {
    try {
      const refreshed = await options.loadFollowers(true);
      if (!refreshed.refreshFailed) {
        loaded = { ...refreshed, throttled: false };
        follows = snapshotHasUser(loaded.snapshot, user);
      }
    } catch {
      // keep the cached answer
    }
  }

  if (follows) {
    const checkout = options.checkout();
    if (!checkout) return { status: "unavailable" };
    return {
      status: "following",
      username: user.username,
      name: user.name,
      checkout,
    };
  }
  if (loaded.refreshFailed || !loaded.snapshot.complete) {
    return { status: "unavailable" };
  }
  return {
    status: "not_following",
    username: user.username,
    throttled: loaded.throttled,
  };
}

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

  const follows = snapshotHasUser(loaded.snapshot, user);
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

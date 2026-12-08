export type ExamLang = "en" | "es" | "pt";

export type FollowerSnapshot = {
  ids: string[];
  usernames: string[];
  fetchedAt: number;
  complete: boolean;
  pages: number;
};

export type LoadedSnapshot = {
  snapshot: FollowerSnapshot;
  throttled: boolean;
  refreshFailed: boolean;
};

export type XUserRecord =
  | { found: true; id: string; username: string; name: string | null }
  | { found: false };

export type PublicCheck =
  | {
      status: "following";
      username: string;
      name: string | null;
      checkout: Record<ExamLang, string>;
    }
  | { status: "not_following"; username: string; throttled: boolean }
  | { status: "not_found"; username: string }
  | { status: "invalid" }
  | { status: "unavailable" }
  | { status: "rate_limited"; retryAfter: number };

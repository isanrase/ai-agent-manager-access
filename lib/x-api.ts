import "server-only";

import { TARGET_USER_ID } from "@/lib/brand";
import { followerMaxPages } from "@/lib/mode";
import type { FollowerSnapshot, XUserRecord } from "@/lib/types";

export class XApiError extends Error {
  readonly status: number;

  constructor(status: number) {
    super(`X API request failed (${status})`);
    this.name = "XApiError";
    this.status = status;
  }
}

export class FollowerListTooLargeError extends Error {
  constructor() {
    super("Follower list exceeded X_FOLLOWERS_MAX_PAGES");
    this.name = "FollowerListTooLargeError";
  }
}

type FetchLike = typeof fetch;

function apiBase(override?: string): string {
  const raw = (override ?? process.env.X_API_BASE_URL ?? "https://api.x.com").trim();
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new XApiError(400);
  }
  if (url.protocol !== "https:") throw new XApiError(400);
  return url.origin;
}

function tokenOrThrow(override?: string): string {
  const token = (override ?? process.env.X_BEARER_TOKEN ?? "").trim();
  if (!token) throw new XApiError(401);
  return token;
}

async function xFetch(
  url: URL,
  token: string,
  fetchImpl: FetchLike,
): Promise<unknown> {
  let response: Response;
  try {
    response = await fetchImpl(url, {
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(20_000),
    });
  } catch (error) {
    if (error instanceof XApiError) throw error;
    throw new XApiError(503);
  }

  if (response.status >= 300 && response.status < 400) {
    throw new XApiError(response.status);
  }

  const text = await response.text();
  if (text.length > 2_000_000) throw new XApiError(502);

  let body: unknown = null;
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      throw new XApiError(response.ok ? 502 : response.status);
    }
  }

  if (!response.ok) throw new XApiError(response.status);
  return body;
}

function errorTitles(body: unknown): string[] {
  if (!body || typeof body !== "object") return [];
  const errors = (body as { errors?: unknown }).errors;
  if (!Array.isArray(errors)) return [];
  return errors
    .map((error) => {
      if (!error || typeof error !== "object") return "";
      const record = error as { title?: unknown; type?: unknown };
      return `${String(record.title ?? "")} ${String(record.type ?? "")}`.toLowerCase();
    })
    .filter(Boolean);
}

export async function fetchUserByUsername(
  username: string,
  options?: { fetchImpl?: FetchLike; token?: string; baseUrl?: string },
): Promise<XUserRecord> {
  const fetchImpl = options?.fetchImpl ?? fetch;
  const url = new URL(
    `/2/users/by/username/${encodeURIComponent(username)}`,
    apiBase(options?.baseUrl),
  );
  url.searchParams.set("user.fields", "id,name,username");

  let body: unknown;
  try {
    body = await xFetch(url, tokenOrThrow(options?.token), fetchImpl);
  } catch (error) {
    if (error instanceof XApiError && error.status === 404) return { found: false };
    throw error;
  }

  const data = (body as { data?: { id?: unknown; username?: unknown; name?: unknown } } | null)
    ?.data;
  if (!data?.id || !data.username) {
    const titles = errorTitles(body);
    if (titles.some((title) => title.includes("not found"))) return { found: false };
    throw new XApiError(502);
  }

  console.info(JSON.stringify({ event: "x_user_lookup", found: true }));
  return {
    found: true,
    id: String(data.id),
    username: String(data.username),
    name: data.name ? String(data.name) : null,
  };
}

export async function fetchAllFollowers(options?: {
  fetchImpl?: FetchLike;
  token?: string;
  baseUrl?: string;
  now?: number;
  maxPages?: number;
  userId?: string;
}): Promise<FollowerSnapshot> {
  const fetchImpl = options?.fetchImpl ?? fetch;
  const token = tokenOrThrow(options?.token);
  const base = apiBase(options?.baseUrl);
  const maxPages = options?.maxPages ?? followerMaxPages();
  const userId = options?.userId ?? TARGET_USER_ID;
  const ids: string[] = [];
  const usernames: string[] = [];
  let paginationToken: string | undefined;
  let pages = 0;

  while (pages < maxPages) {
    const url = new URL(`/2/users/${encodeURIComponent(userId)}/followers`, base);
    url.searchParams.set("max_results", "1000");
    url.searchParams.set("user.fields", "username");
    if (paginationToken) url.searchParams.set("pagination_token", paginationToken);

    const body = await xFetch(url, token, fetchImpl);
    pages += 1;
    const data = (body as { data?: unknown } | null)?.data;
    if (Array.isArray(data)) {
      for (const entry of data) {
        if (!entry || typeof entry !== "object") continue;
        const record = entry as { id?: unknown; username?: unknown };
        if (record.id !== undefined && record.id !== null) ids.push(String(record.id));
        if (typeof record.username === "string" && record.username) {
          usernames.push(record.username.toLowerCase());
        }
      }
    }

    const next = (body as { meta?: { next_token?: unknown } } | null)?.meta?.next_token;
    paginationToken = typeof next === "string" && next ? next : undefined;
    if (!paginationToken) {
      const snapshot = {
        ids,
        usernames,
        fetchedAt: options?.now ?? Date.now(),
        complete: true,
        pages,
      };
      console.info(
        JSON.stringify({
          event: "x_followers_fetched",
          pages: snapshot.pages,
          accounts: snapshot.ids.length,
          complete: true,
        }),
      );
      return snapshot;
    }
  }

  throw new FollowerListTooLargeError();
}

export function snapshotHasUser(
  snapshot: FollowerSnapshot,
  user: { id: string; username: string },
): boolean {
  if (snapshot.ids.includes(user.id)) return true;
  return snapshot.usernames.includes(user.username.toLowerCase());
}

const USERNAME = /^[A-Za-z0-9_]{1,15}$/;

const HOSTS = new Set([
  "x.com",
  "www.x.com",
  "mobile.x.com",
  "twitter.com",
  "www.twitter.com",
  "mobile.twitter.com",
]);

export type ParsedUsername =
  | { ok: true; username: string }
  | { ok: false };

export function parseUsername(input: string): ParsedUsername {
  let value = input.trim();
  if (!value || value.length > 300) return { ok: false };

  const looksLikeUrl =
    /^https?:\/\//i.test(value) ||
    /^(?:www\.|mobile\.)?(?:x|twitter)\.com\//i.test(value);

  if (looksLikeUrl) {
    const withProtocol = /^https?:\/\//i.test(value) ? value : `https://${value}`;
    let url: URL;
    try {
      url = new URL(withProtocol);
    } catch {
      return { ok: false };
    }
    if (url.protocol !== "https:" && url.protocol !== "http:") return { ok: false };
    if (!HOSTS.has(url.hostname.toLowerCase())) return { ok: false };
    const parts = url.pathname.split("/").filter(Boolean);
    if (parts.length !== 1) return { ok: false };
    try {
      value = decodeURIComponent(parts[0] ?? "");
    } catch {
      return { ok: false };
    }
  }

  value = value.replace(/^@+/, "");
  if (!USERNAME.test(value)) return { ok: false };
  return { ok: true, username: value };
}

/** Strip a typed leading @, and replace a pasted profile URL with the handle. */
export function cleanTypedUsername(input: string): string {
  const trimmed = input.trim();
  const looksLikeUrl =
    /^https?:\/\//i.test(trimmed) ||
    /^(?:www\.|mobile\.)?(?:x|twitter)\.com\//i.test(trimmed);
  if (looksLikeUrl) {
    const parsed = parseUsername(trimmed);
    if (parsed.ok) return parsed.username;
  }
  return input.replace(/^@+/, "");
}

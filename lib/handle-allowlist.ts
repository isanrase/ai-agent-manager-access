import "server-only";

import { replaceAllowlist } from "@/lib/allowlist";
import { clientIp, json } from "@/lib/http";
import { consumeRateLimit } from "@/lib/rate-limit";
import { providedSecret, secretsMatch } from "@/lib/secret";

export async function handleAllowlist(request: Request): Promise<Response> {
  const limit = consumeRateLimit(`allowlist:${clientIp(request)}`);
  if (!limit.ok) {
    return json({ status: "rate_limited" }, 429, {
      "retry-after": String(limit.retryAfter),
    });
  }

  const expected = process.env.ALLOWLIST_SYNC_SECRET?.trim() ?? "";
  if (!expected) return json({ status: "unavailable" }, 503);

  const provided = providedSecret(request);
  if (!provided || !secretsMatch(provided, expected)) {
    return json({ status: "unauthorized" }, 401);
  }

  let payload: unknown;
  try {
    const text = await request.text();
    if (text.length > 1_000_000) return json({ status: "invalid" }, 400);
    payload = JSON.parse(text);
  } catch {
    return json({ status: "invalid" }, 400);
  }

  try {
    const list = await replaceAllowlist(payload);
    return json({
      status: "ok",
      usernames: list.usernames.size,
      ids: list.ids.size,
    });
  } catch {
    return json({ status: "invalid" }, 400);
  }
}

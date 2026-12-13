import "server-only";

import { allowlistHas, readAllowlist } from "@/lib/allowlist";
import { checkoutUrls } from "@/lib/checkout.server";
import { clientIp, json } from "@/lib/http";
import { checkMock } from "@/lib/mock-check";
import { resolveMode } from "@/lib/mode";
import { consumeRateLimit } from "@/lib/rate-limit";
import type { PublicCheck } from "@/lib/types";
import { storyLogLine } from "@/lib/story-log";
import { parseUsername } from "@/lib/username";

function respond(result: PublicCheck): Response {
  switch (result.status) {
    case "following":
      return json({
        status: "following",
        username: result.username,
        name: result.name,
        checkout: result.checkout,
      });
    case "not_following":
      return json({
        status: "not_following",
        username: result.username,
        throttled: result.throttled,
      });
    case "not_found":
      return json({ status: "not_found", username: result.username }, 404);
    case "invalid":
      return json({ status: "invalid" }, 400);
    case "rate_limited":
      return json({ status: "rate_limited" }, 429, {
        "retry-after": String(result.retryAfter),
      });
    default:
      return json({ status: "unavailable" }, 503);
  }
}

async function checkAllowlist(username: string): Promise<PublicCheck> {
  const list = await readAllowlist();
  if (allowlistHas(list, { username })) {
    const checkout = checkoutUrls();
    if (!checkout) return { status: "unavailable" };
    return {
      status: "following",
      username,
      name: null,
      checkout,
    };
  }
  return { status: "not_following", username, throttled: false };
}

export async function handleCheck(request: Request): Promise<Response> {
  const limit = consumeRateLimit(`check:${clientIp(request)}`);
  if (!limit.ok) return respond({ status: "rate_limited", retryAfter: limit.retryAfter });

  let payload: unknown;
  try {
    const text = await request.text();
    if (text.length > 4_000) return respond({ status: "invalid" });
    payload = JSON.parse(text);
  } catch {
    return respond({ status: "invalid" });
  }

  if (!payload || typeof payload !== "object") return respond({ status: "invalid" });
  const body = payload as { username?: unknown; force?: unknown; language?: unknown };
  if (typeof body.username !== "string") return respond({ status: "invalid" });
  const parsed = parseUsername(body.username);
  if (!parsed.ok) return respond({ status: "invalid" });
  const force = body.force === true;

  try {
    const { mode, fallback } = resolveMode();
    if (fallback) console.warn(`follow check fallback: ${fallback}`);

    let result: PublicCheck;
    if (mode === "mock") result = checkMock(parsed.username);
    else if (mode === "allowlist") result = await checkAllowlist(parsed.username);
    else {
      const { checkWithXApi } = await import("@/lib/x-api-check");
      result = await checkWithXApi(parsed.username, force);
    }
    if (result.status === "following" || result.status === "not_following") {
      const line = storyLogLine({
        event: "check_result",
        language: body.language,
        referrer: request.headers.get("referer"),
        result: result.status,
      });
      if (line) console.log(line);
    }
    return respond(result);
  } catch (error) {
    console.error(
      JSON.stringify({
        event: "check_failed",
        name: error instanceof Error ? error.name : "Error",
      }),
    );
    return respond({ status: "unavailable" });
  }
}

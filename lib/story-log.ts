const EVENTS = new Set(["story_view", "check_result", "checkout_click"]);
const STEPS = new Set(["language", "about", "invite", "exam"]);

function languageOf(value: unknown): "en" | "es" | "pt" | null {
  return value === "en" || value === "es" || value === "pt" ? value : null;
}

function referrerOf(value: unknown): string | null {
  if (typeof value !== "string" || value.length === 0 || value.length > 500) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    return `${url.origin}${url.pathname}`.slice(0, 180);
  } catch {
    return null;
  }
}

/** One console line for Vercel runtime logs. Query strings are dropped so coupons never land in logs. */
export function storyLogLine(input: {
  event: unknown;
  language?: unknown;
  referrer?: unknown;
  step?: unknown;
  result?: unknown;
}): string | null {
  if (typeof input.event !== "string" || !EVENTS.has(input.event)) return null;
  const step = typeof input.step === "string" && STEPS.has(input.step) ? input.step : null;
  const result =
    input.result === "following" || input.result === "not_following" ? input.result : null;
  if (input.event === "check_result" && !result) return null;
  if (input.event === "story_view" && !step) return null;
  return JSON.stringify({
    event: input.event,
    language: languageOf(input.language),
    referrer: referrerOf(input.referrer),
    step,
    result,
  });
}

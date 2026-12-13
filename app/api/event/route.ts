import { clientIp, json } from "@/lib/http";
import { consumeRateLimit } from "@/lib/rate-limit";
import { storyLogLine } from "@/lib/story-log";

export async function POST(request: Request) {
  const limit = consumeRateLimit(`event:${clientIp(request)}`);
  if (!limit.ok) return json({ ok: false }, 429);

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return json({ ok: false }, 400);
  }
  if (!payload || typeof payload !== "object") return json({ ok: false }, 400);
  const body = payload as { event?: unknown; language?: unknown; step?: unknown; referrer?: unknown };
  if (body.event === "check_result") return json({ ok: false }, 400);

  const line = storyLogLine({
    event: body.event,
    language: body.language,
    step: body.step,
    referrer: body.referrer ?? request.headers.get("referer"),
  });
  if (!line) return json({ ok: false }, 400);
  console.log(line);
  return json({ ok: true });
}

import { checkoutUrls } from "@/lib/checkout.server";
import { storyLogLine } from "@/lib/story-log";
import type { ExamLang } from "@/lib/types";

function examLang(value: string | null): ExamLang | null {
  return value === "en" || value === "es" || value === "pt" ? value : null;
}

export async function GET(request: Request) {
  const lang = examLang(new URL(request.url).searchParams.get("lang"));
  const line = storyLogLine({
    event: "checkout_click",
    language: lang,
    step: "exam",
    referrer: request.headers.get("referer"),
  });
  if (line) console.log(line);
  const url = lang ? checkoutUrls()?.[lang] : null;
  if (!url) {
    const fallback = new URL("/unavailable", request.url);
    if (lang) fallback.searchParams.set("lang", lang);
    return Response.redirect(fallback.toString(), 302);
  }
  return Response.redirect(url, 302);
}

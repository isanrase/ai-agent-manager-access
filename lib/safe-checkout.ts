import type { ExamLang } from "@/lib/types";

const LANGS: ExamLang[] = ["en", "es", "pt"];

export function safeCheckoutUrl(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 500) return null;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;
  if (url.hostname !== "certiprof.com") return null;
  if (!url.pathname.startsWith("/cart/")) return null;
  if (url.username || url.password) return null;
  return value;
}

export function safeCheckoutMap(
  value: unknown,
): Record<ExamLang, string> | null {
  if (!value || typeof value !== "object") return null;
  const source = value as Record<string, unknown>;
  const checkout = {} as Record<ExamLang, string>;
  for (const lang of LANGS) {
    const url = safeCheckoutUrl(source[lang]);
    if (!url) return null;
    checkout[lang] = url;
  }
  return checkout;
}

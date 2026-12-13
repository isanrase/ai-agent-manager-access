import "server-only";

import type { ExamLang } from "@/lib/types";

function readUrl(name: string): string | null {
  const value = process.env[name]?.trim();
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return null;
    return value;
  } catch {
    return null;
  }
}

/**
 * Checkout links are server-only and come from the environment.
 * The exam step redirects through /api/go, which reads the URL for the chosen language.
 */
export function checkoutUrls(): Record<ExamLang, string> | null {
  const en = readUrl("CHECKOUT_URL_EN");
  const es = readUrl("CHECKOUT_URL_ES");
  const pt = readUrl("CHECKOUT_URL_PT");
  if (!en || !es || !pt) return null;
  return { en, es, pt };
}

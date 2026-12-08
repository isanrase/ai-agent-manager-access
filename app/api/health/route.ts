import { connection } from "next/server";

import { json } from "@/lib/http";
import { previewUsername, resolveMode } from "@/lib/mode";

export async function GET() {
  await connection();
  const resolved = resolveMode();
  if (resolved.fallback) console.warn(`follow check fallback: ${resolved.fallback}`);
  return json({
    ok: true,
    mode: resolved.mode,
    previewUser: resolved.mode === "mock" ? previewUsername() : null,
  });
}

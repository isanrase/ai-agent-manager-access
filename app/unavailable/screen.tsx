"use client";

import { useSyncExternalStore } from "react";

import { ErrorScreen } from "@/components/error-screen";
import { withBase } from "@/lib/public-path";

function subscribe(): () => void {
  return () => {};
}

function retryHref(): string {
  const lang = new URLSearchParams(window.location.search).get("lang");
  return lang === "en" || lang === "es" || lang === "pt" ? withBase("/api/go?lang=" + lang) : withBase("/");
}

export function UnavailableScreen() {
  const href = useSyncExternalStore(subscribe, retryHref, () => withBase("/"));
  return <ErrorScreen kind="checkout" retryHref={href} />;
}

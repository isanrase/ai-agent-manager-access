"use client";

import { useSyncExternalStore } from "react";

import { ErrorScreen } from "@/components/error-screen";

function subscribe(): () => void {
  return () => {};
}

function retryHref(): string {
  const lang = new URLSearchParams(window.location.search).get("lang");
  return lang === "en" || lang === "es" || lang === "pt" ? "/api/go?lang=" + lang : "/";
}

export function UnavailableScreen() {
  const href = useSyncExternalStore(subscribe, retryHref, () => "/");
  return <ErrorScreen kind="checkout" retryHref={href} />;
}

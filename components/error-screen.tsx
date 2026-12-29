"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useSyncExternalStore } from "react";

import { BrandHeader, Kinetic } from "@/components/brand";
import { text, type Lang } from "@/components/copy";
import {
  errorButtons,
  errorCopy,
  LANG_STORAGE_KEY,
  pickErrorLang,
  type ErrorKind,
} from "@/components/error-copy";
import { Shield, ShieldBackdrop } from "@/components/shield";
import { withBase } from "@/lib/public-path";

type Props = {
  kind: ErrorKind;
  onRetry?: () => void;
  retryHref?: string;
};

function readStored(): string | null {
  try {
    return window.sessionStorage.getItem(LANG_STORAGE_KEY);
  } catch {
    return null;
  }
}

function subscribe(): () => void {
  return () => {};
}

function clientLang(): Lang {
  const query = new URLSearchParams(window.location.search).get("lang");
  return pickErrorLang({ query, stored: readStored(), browser: navigator.languages });
}

export function ErrorScreen({ kind, onRetry, retryHref }: Props) {
  const lang = useSyncExternalStore<Lang>(subscribe, clientLang, () => "en");

  useEffect(() => {
    document.documentElement.lang = lang === "en" ? "en-US" : lang === "pt" ? "pt-BR" : "es";
    document.documentElement.dataset.ready = "true";
  }, [lang]);

  const copy = errorCopy[lang][kind];
  const buttons = errorButtons(lang);
  const showRetry = Boolean(onRetry || retryHref);

  return (
    <main className="stage">
      <div className="phone sh err" data-kind={kind}>
        <ShieldBackdrop />
        <BrandHeader />
        <section className="err-body" aria-live="polite">
          <Shield mark={kind === "notFound" ? "404" : "alert"} className="sh-shield-md" />
          <div className="err-card sh-glass">
            <p className="kicker sh-kicker">{copy.kicker}</p>
            <Kinetic key={lang} className="err-title" value={copy.title} />
            <p className="err-text">{copy.body}</p>
            <div className="err-actions">
              {showRetry ? (
                onRetry ? (
                  <button type="button" className="button button-cta sh-cta" onClick={onRetry}>
                    {buttons.retry}
                  </button>
                ) : (
                  <a className="button button-cta sh-cta" href={retryHref}>
                    {buttons.retry}
                  </a>
                )
              ) : null}
              <Link className={showRetry ? "button button-ghost" : "button button-cta sh-cta"} href="/">
                {buttons.home}
              </Link>
            </div>
          </div>
          <div className="sh-trust">
            <Image src={withBase("/brand/ansi-member-white.svg")} alt={text(lang, "trustAnsiAlt")} width={272} height={112} unoptimized />
            <span className="sh-trust-sep" aria-hidden="true" />
            <Image src={withBase("/brand/itcc-member-white.svg")} alt={text(lang, "trustItccAlt")} width={166} height={112} unoptimized />
          </div>
        </section>
      </div>
    </main>
  );
}

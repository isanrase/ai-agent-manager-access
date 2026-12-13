"use client";

import { useEffect, useRef, useState } from "react";

import { text, type Lang } from "@/components/copy";
import { FOLLOW_URL, PROFILE_URL, TARGET_USERNAME } from "@/lib/brand";
import {
  clearGate,
  readGate,
  RETURN_RETRY_DELAYS_MS,
  retryFollowCheck,
  writeGate,
  type StoredGate,
} from "@/lib/gate-session";
import { safeCheckoutMap } from "@/lib/safe-checkout";
import { moveStory, STORY_STEPS, storyStepName } from "@/lib/story-flow";
import type { ExamLang } from "@/lib/types";
import { cleanTypedUsername, parseUsername } from "@/lib/username";

type CheckResult =
  | { status: "following"; username: string; checkout: Record<ExamLang, string> }
  | { status: "not_following"; username: string; throttled: boolean }
  | { status: "not_found" | "invalid" | "rate_limited" | "unavailable" };

const LANGS: { id: Lang; key: "langEnglish" | "langSpanish" | "langPortuguese" }[] = [
  { id: "en", key: "langEnglish" },
  { id: "es", key: "langSpanish" },
  { id: "pt", key: "langPortuguese" },
];

function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function postEvent(event: "story_view" | "checkout_click", language: Lang | null, step: string) {
  const body = JSON.stringify({
    event,
    language,
    step,
    referrer: document.referrer,
  });
  if (navigator.sendBeacon && event === "checkout_click") {
    navigator.sendBeacon("/api/event", new Blob([body], { type: "application/json" }));
    return;
  }
  void fetch("/api/event", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body,
    keepalive: true,
  }).catch(() => {});
}

export function Gate() {
  const [lang, setLang] = useState<Lang | null>(null);
  const [step, setStep] = useState(0);
  const [value, setValue] = useState("");
  const [verified, setVerified] = useState(false);
  const [checkout, setCheckout] = useState<Record<ExamLang, string> | null>(null);
  const [phase, setPhase] = useState<"idle" | "checking" | "not_following" | "error">("idle");
  const [errorCode, setErrorCode] = useState<"invalid" | "not_found" | "unavailable" | "rate_limited">(
    "invalid",
  );
  const [throttled, setThrottled] = useState(false);
  const [blocked, setBlocked] = useState<"lang" | "follow" | null>(null);
  const [previewUser, setPreviewUser] = useState<string | null>(null);
  const [savedName, setSavedName] = useState(false);
  const loopRef = useRef(0);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const copyLang: Lang = lang ?? "en";

  useEffect(() => {
    document.documentElement.lang = copyLang === "pt" ? "pt" : copyLang;
    document.documentElement.dataset.ready = "true";
  }, [copyLang]);

  useEffect(() => {
    postEvent("story_view", lang, storyStepName(step));
  }, [step, lang]);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/health", { signal: controller.signal })
      .then((response) => response.json())
      .then((body: { mode?: unknown; previewUser?: unknown }) => {
        if (body.mode !== "mock") return;
        if (typeof body.previewUser === "string" && body.previewUser) setPreviewUser(body.previewUser);
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  async function fetchCheck(username: string, force: boolean, language: Lang | null): Promise<CheckResult> {
    const response = await fetch("/api/check", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ username, force, language }),
    });
    const body: unknown = await response.json();
    const status =
      body && typeof body === "object" && "status" in body
        ? String((body as { status: unknown }).status)
        : "";
    const record = (body ?? {}) as { username?: unknown; throttled?: unknown; checkout?: unknown };
    const name = typeof record.username === "string" ? record.username : username;
    if (status === "following") {
      const links = safeCheckoutMap(record.checkout);
      if (!links) return { status: "unavailable" };
      return { status: "following", username: name, checkout: links };
    }
    if (status === "not_following") {
      return { status: "not_following", username: name, throttled: record.throttled === true };
    }
    if (status === "not_found" || status === "invalid" || status === "rate_limited") return { status };
    return { status: "unavailable" };
  }

  function unlock(result: Extract<CheckResult, { status: "following" }>, sessionLang: Lang) {
    setVerified(true);
    setCheckout(result.checkout);
    setLang(sessionLang);
    setPhase("idle");
    setStep(3);
    const current = readGate(storage());
    if (current) writeGate(storage(), { ...current, pendingFollow: false, lang: sessionLang });
  }

  async function resume(session: StoredGate, id: number) {
    setLang(session.lang);
    setValue(session.username);
    setSavedName(true);
    setStep(2);
    setPhase("checking");
    const outcome = await retryFollowCheck({
      delays: session.pendingFollow ? RETURN_RETRY_DELAYS_MS : [0],
      sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
      cancelled: () => id !== loopRef.current,
      check: async () => {
        try {
          const result = await fetchCheck(session.username, true, session.lang);
          if (result.status === "following") return { kind: "following" as const, result };
          if (result.status === "not_following" || result.status === "unavailable") {
            return { kind: "not_following" as const, result };
          }
          return { kind: "stop" as const, result };
        } catch {
          return { kind: "not_following" as const, result: { status: "unavailable" as const } };
        }
      },
    });
    if (id !== loopRef.current || outcome.kind === "cancelled") return;
    if (outcome.kind === "following") {
      unlock(outcome.result, session.lang);
      return;
    }
    if (outcome.kind === "stop" && outcome.result.status !== "unavailable") {
      setPhase("error");
      setErrorCode(
        outcome.result.status === "not_found" ||
          outcome.result.status === "invalid" ||
          outcome.result.status === "rate_limited"
          ? outcome.result.status
          : "unavailable",
      );
      return;
    }
    if (outcome.kind === "not_following" && outcome.result.status === "not_following") {
      setThrottled(outcome.result.throttled);
      setPhase("not_following");
      return;
    }
    setPhase("error");
    setErrorCode("unavailable");
  }

  useEffect(() => {
    const saved = readGate(storage());
    if (!saved) return;
    const id = ++loopRef.current;
    const timer = window.setTimeout(() => {
      setLang(saved.lang);
      if (saved.username) void resume(saved, id);
    }, 0);
    return () => {
      window.clearTimeout(timer);
      loopRef.current += 1;
    };
    // Restore a saved visit once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let timer = 0;
    const onReturn = () => {
      if (document.visibilityState === "hidden") return;
      const session = readGate(storage());
      if (!session?.pendingFollow) return;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        const id = ++loopRef.current;
        void resume(session, id);
      }, 200);
    };
    document.addEventListener("visibilitychange", onReturn);
    window.addEventListener("pageshow", onReturn);
    window.addEventListener("focus", onReturn);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onReturn);
      window.removeEventListener("pageshow", onReturn);
      window.removeEventListener("focus", onReturn);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function choose(next: Lang) {
    setLang(next);
    setBlocked(null);
    const current = readGate(storage());
    if (current) writeGate(storage(), { ...current, lang: next });
  }

  function go(direction: -1 | 1) {
    const next = moveStory(step, direction, {
      verified,
      languageChosen: lang !== null,
    });
    if (next === step && direction > 0) {
      setBlocked(step === 0 ? "lang" : "follow");
      return;
    }
    setBlocked(null);
    setStep(next);
  }

  async function verify() {
    const parsed = parseUsername(value);
    if (!parsed.ok || !lang) {
      setPhase("error");
      setErrorCode("invalid");
      return;
    }
    writeGate(storage(), { username: parsed.username, lang, pendingFollow: false });
    setSavedName(true);
    setPhase("checking");
    loopRef.current += 1;
    try {
      const result = await fetchCheck(parsed.username, false, lang);
      if (result.status === "following") {
        unlock(result, lang);
        return;
      }
      if (result.status === "not_following") {
        setThrottled(result.throttled);
        setPhase("not_following");
        return;
      }
      setPhase("error");
      setErrorCode(result.status === "unavailable" ? "unavailable" : result.status);
    } catch {
      setPhase("error");
      setErrorCode("unavailable");
    }
  }

  const examLang: ExamLang = lang ?? "en";
  const examHref = checkout?.[examLang];

  return (
    <div className="stage">
      <div
        className="phone"
        data-step={storyStepName(step)}
        onTouchStart={(event) => {
          const point = event.changedTouches[0];
          if (!point) return;
          touch.current = { x: point.clientX, y: point.clientY };
        }}
        onTouchEnd={(event) => {
          const start = touch.current;
          const point = event.changedTouches[0];
          touch.current = null;
          if (!start || !point) return;
          const dx = point.clientX - start.x;
          const dy = point.clientY - start.y;
          if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy)) return;
          go(dx < 0 ? 1 : -1);
        }}
      >
        <div className="bars" role="tablist" aria-label={text(copyLang, "storyProgress")}>
          {STORY_STEPS.map((name, index) => (
            <span key={name} data-state={index < step ? "done" : index === step ? "current" : "todo"} />
          ))}
        </div>

        <div className="track" key={step}>
          {step === 0 ? (
          <section className="slide slide-lang">
            <p className="kicker">{text(copyLang, "storyLangBody")}</p>
            <h1>{text(copyLang, "storyLangTitle")}</h1>
            <div className="choices" role="listbox" aria-label={text(copyLang, "langLabel")}>
              {LANGS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  aria-selected={lang === item.id}
                  onClick={() => choose(item.id)}
                >
                  {text(copyLang, item.key)}
                </button>
              ))}
            </div>
          </section>
          ) : null}
          {step === 1 ? (
          <section className="slide slide-about">
            <div className="net" aria-hidden="true">
              <svg viewBox="0 0 320 210">
                <defs>
                  <linearGradient id="net-line" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="#003BC8" />
                    <stop offset="0.55" stopColor="#6D30EE" />
                    <stop offset="1" stopColor="#14C4ED" />
                  </linearGradient>
                </defs>
                <g className="net-links" fill="none" stroke="url(#net-line)" strokeWidth="1.6">
                  <path d="M160 28 L64 78" />
                  <path d="M160 28 L256 78" />
                  <path d="M64 78 L160 128" />
                  <path d="M256 78 L160 128" />
                  <path d="M160 128 L96 182" />
                  <path d="M160 128 L224 182" />
                  <path d="M64 78 L256 78" />
                </g>
                <g className="net-nodes">
                  <circle cx="160" cy="28" r="10" />
                  <circle cx="64" cy="78" r="7" />
                  <circle cx="256" cy="78" r="7" />
                  <circle cx="160" cy="128" r="12" />
                  <circle cx="96" cy="182" r="6" />
                  <circle cx="224" cy="182" r="6" />
                </g>
              </svg>
            </div>
            <p className="kicker">{text(copyLang, "storyAboutKicker")}</p>
            <h1>{text(copyLang, "storyAboutTitle")}</h1>
            <ul className="chips">
              <li>
                <strong>{text(copyLang, "chipWhat")}</strong>
                <span>{text(copyLang, "storyAbout1")}</span>
              </li>
              <li>
                <strong>{text(copyLang, "chipWhy")}</strong>
                <span>{text(copyLang, "storyAbout2")}</span>
              </li>
              <li>
                <strong>{text(copyLang, "chipImpact")}</strong>
                <span>{text(copyLang, "storyAbout4")}</span>
              </li>
            </ul>
          </section>
          ) : null}
          {step === 2 ? (
          <section className="slide">
            <p className="kicker">{text(copyLang, "storyInviteKicker")}</p>
            <h1>{text(copyLang, "storyInviteTitle")}</h1>
            <p className="body">{text(copyLang, "storyInviteBody")}</p>
            <a
              className="button"
              href={FOLLOW_URL}
              target="_blank"
              rel="noopener"
              onClick={() => {
                const parsed = parseUsername(value);
                if (!parsed.ok || !lang) return;
                writeGate(storage(), { username: parsed.username, lang, pendingFollow: true });
                setSavedName(true);
              }}
            >
              {text(copyLang, "followCta", { handle: TARGET_USERNAME })}
            </a>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void verify();
              }}
            >
              <label className="field" htmlFor="x-username">
                {text(copyLang, "usernameLabel")}
              </label>
              <input
                id="x-username"
                name="username"
                value={value}
                placeholder={text(copyLang, "placeholder")}
                inputMode="text"
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
                autoComplete="username"
                enterKeyHint="go"
                maxLength={300}
                onPaste={(event) => {
                  const pasted = event.clipboardData.getData("text");
                  const cleaned = cleanTypedUsername(pasted);
                  if (cleaned === pasted) return;
                  event.preventDefault();
                  setValue(cleaned);
                }}
                onChange={(event) => setValue(event.target.value.replace(/^@+/, ""))}
              />
              <button className="button button-ghost" type="submit">
                {phase === "checking" ? text(copyLang, "checkingFollow") : text(copyLang, "submit")}
              </button>
            </form>
            {phase === "checking" ? (
              <p className="status" role="status">
                <span className="spinner" aria-hidden="true" />
                {text(copyLang, "checkingFollow")}
              </p>
            ) : null}
            {phase === "not_following" ? (
              <p className="status" role="status">
                {text(copyLang, "notFollowingTitle")}
              </p>
            ) : null}
            {phase === "error" ? (
              <p className="status alert" role="alert">
                {text(
                  copyLang,
                  errorCode === "not_found"
                    ? "notFound"
                    : errorCode === "rate_limited"
                      ? "rateLimited"
                      : errorCode,
                )}
              </p>
            ) : null}
            {phase === "not_following" || phase === "error" || savedName ? (
              <>
                <p className="fine">{text(copyLang, "returnHint")}</p>
                <button
                  className="text-button"
                  type="button"
                  onClick={() => {
                    const parsed = parseUsername(value);
                    if (parsed.ok && lang) {
                      writeGate(storage(), { username: parsed.username, lang, pendingFollow: true });
                      setSavedName(true);
                      const id = ++loopRef.current;
                      void resume({ username: parsed.username, lang, pendingFollow: true }, id);
                    }
                  }}
                >
                  {text(copyLang, "recheck")}
                </button>
                <button
                  className="text-button"
                  type="button"
                  onClick={() => {
                    clearGate(storage());
                    setValue("");
                    setSavedName(false);
                    setPhase("idle");
                  }}
                >
                  {text(copyLang, "edit")}
                </button>
              </>
            ) : null}
            {throttled ? <p className="fine">{text(copyLang, "throttled")}</p> : null}
            {previewUser ? <p className="fine">{text(copyLang, "preview", { user: previewUser })}</p> : null}
          </section>
          ) : null}
          {step === 3 ? (
          <section className="slide slide-exam">
            <p className="kicker">{text(copyLang, "storyExamKicker")}</p>
            <h1>{text(copyLang, "storyExamTitle")}</h1>
            <p className="body">{text(copyLang, "storyExamBody")}</p>
            {examHref ? (
              <a
                className="button button-cta"
                href={examHref}
                onClick={() => postEvent("checkout_click", lang, "exam")}
              >
                {text(copyLang, "storyExamCta")}
              </a>
            ) : (
              <p className="status">{text(copyLang, "unavailable")}</p>
            )}
            <p className="credit">
              {text(copyLang, "creditBefore")}{" "}
              <a href={PROFILE_URL} target="_blank" rel="noopener">
                @{TARGET_USERNAME}
              </a>{" "}
              {text(copyLang, "creditAfter")}
            </p>
          </section>
          ) : null}
        </div>

        <div className="hits" aria-hidden="true">
          <button type="button" className="hit" tabIndex={-1} onClick={() => go(-1)} />
          <button type="button" className="hit" tabIndex={-1} onClick={() => go(1)} />
        </div>

        <div className="nav">
          <button type="button" className="text-button" onClick={() => go(-1)} disabled={step === 0}>
            {text(copyLang, "storyBack")}
          </button>
          {step < 2 || (step === 2 && verified) ? (
            <button type="button" className="button button-next" onClick={() => go(1)}>
              {text(copyLang, "storyNext")}
            </button>
          ) : null}
        </div>
        {blocked ? (
          <p className="blocked" role="status">
            {text(copyLang, blocked === "lang" ? "storyNeedLang" : "storyNeedFollow")}
          </p>
        ) : null}
      </div>
    </div>
  );
}

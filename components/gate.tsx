"use client";

import { useEffect, useId, useRef, useState } from "react";

import { CERTIPROF_URL, FOLLOW_URL, PROFILE_URL, TARGET_USERNAME } from "@/lib/brand";
import {
  clearGate,
  readGate,
  RETURN_RETRY_DELAYS_MS,
  retryFollowCheck,
  writeGate,
  type StoredGate,
} from "@/lib/gate-session";
import { safeCheckoutMap } from "@/lib/safe-checkout";
import { cleanTypedUsername, parseUsername } from "@/lib/username";
import type { ExamLang } from "@/lib/types";
import { text, type Lang } from "@/components/copy";

type Phase =
  | { name: "form" }
  | { name: "verifying"; username: string; resume?: boolean }
  | { name: "not_following"; username: string; throttled: boolean }
  | {
      name: "unlocked";
      username: string;
      checkout: Record<ExamLang, string>;
      redirect?: boolean;
    }
  | { name: "error"; code: "invalid" | "not_found" | "unavailable" | "rate_limited" };

type CheckResult =
  | { status: "following"; username: string; checkout: Record<ExamLang, string> }
  | { status: "not_following"; username: string; throttled: boolean }
  | { status: "not_found" | "invalid" | "rate_limited" | "unavailable" };

const EXAMS: { id: ExamLang; flag: string; label: string }[] = [
  { id: "en", flag: "🇺🇸", label: "English" },
  { id: "es", flag: "🇪🇸", label: "Español" },
  { id: "pt", flag: "🇧🇷", label: "Português" },
];

const LANGS: Lang[] = ["en", "es", "pt"];
const REDIRECT_MS = 5_000;

function Mark() {
  return (
    <svg className="mark" viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="10" fill="#003BC8" />
      <path
        d="M9 16.4 13.2 20.6 23.2 10.6"
        fill="none"
        stroke="#00C9A7"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function Steps({ lang, phase }: { lang: Lang; phase: Phase["name"] }) {
  const items = [
    text(lang, "stepFollow"),
    text(lang, "stepUsername"),
    text(lang, "stepClaim"),
  ];
  const current = phase === "not_following" ? 0 : phase === "unlocked" ? 2 : 1;
  const done = phase === "unlocked" ? new Set([0, 1]) : new Set<number>();

  return (
    <ol className="steps">
      {items.map((label, index) => {
        const state = done.has(index) ? "done" : index === current ? "current" : "todo";
        return (
          <li key={label} data-state={state}>
            <span>{done.has(index) ? "✓" : index + 1}</span>
            {label}
            {index < items.length - 1 ? <i aria-hidden="true">→</i> : null}
          </li>
        );
      })}
    </ol>
  );
}

export function Gate() {
  const fieldId = useId();
  const [lang, setLang] = useState<Lang>("en");
  const [value, setValue] = useState("");
  const [phase, setPhase] = useState<Phase>({ name: "form" });
  const [examLang, setExamLang] = useState<ExamLang>("en");
  const [previewUser, setPreviewUser] = useState<string | null>(null);
  const requestRef = useRef(0);
  const loopRef = useRef(0);
  const panelRef = useRef<HTMLElement>(null);
  const [redirectLeft, setRedirectLeft] = useState(REDIRECT_MS);

  useEffect(() => {
    document.documentElement.lang = lang === "pt" ? "pt" : lang;
    document.documentElement.dataset.ready = "true";
  }, [lang]);

  useEffect(() => {
    if (phase.name !== "unlocked" || !phase.redirect) return;
    const started = Date.now();
    const tick = window.setInterval(() => {
      setRedirectLeft(Math.max(0, REDIRECT_MS - (Date.now() - started)));
    }, 200);
    const timer = window.setTimeout(() => {
      window.location.assign(phase.checkout[examLang]);
    }, REDIRECT_MS);
    return () => {
      window.clearInterval(tick);
      window.clearTimeout(timer);
    };
  }, [phase, examLang]);

  useEffect(() => {
    if (phase.name === "form" || phase.name === "error") return;
    if (!window.matchMedia("(max-width: 640px)").matches) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  }, [phase.name]);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/health", { signal: controller.signal })
      .then((response) => response.json())
      .then((body: { previewUser?: unknown }) => {
        if (typeof body.previewUser === "string" && body.previewUser) {
          setPreviewUser(body.previewUser);
        }
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  const vars = { handle: TARGET_USERNAME };
  const parsed = parseUsername(value);
  const showHint = parsed.ok && value.trim().length > 0;

  function storage(): Storage | null {
    try {
      return window.localStorage;
    } catch {
      return null;
    }
  }

  function remember(username: string, pendingFollow: boolean) {
    writeGate(storage(), { username, lang, pendingFollow });
  }

  async function fetchCheck(username: string, force: boolean): Promise<CheckResult> {
    const response = await fetch("/api/check", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, force }),
    });
    const body: unknown = await response.json();
    const status =
      body && typeof body === "object" && "status" in body
        ? String((body as { status: unknown }).status)
        : "";
    const record = (body ?? {}) as {
      username?: unknown;
      throttled?: unknown;
      checkout?: unknown;
    };
    const name = typeof record.username === "string" ? record.username : username;
    if (status === "following") {
      const checkout = safeCheckoutMap(record.checkout);
      if (!checkout) return { status: "unavailable" };
      return { status: "following", username: name, checkout };
    }
    if (status === "not_following") {
      return { status: "not_following", username: name, throttled: record.throttled === true };
    }
    if (status === "not_found" || status === "invalid" || status === "rate_limited") {
      return { status };
    }
    return { status: "unavailable" };
  }

  function applyResult(
    result: CheckResult,
    fallbackUser: string,
    redirect: boolean,
    exam: Lang = lang,
  ) {
    if (result.status === "following") {
      setExamLang(exam);
      setPhase({
        name: "unlocked",
        username: result.username || fallbackUser,
        checkout: result.checkout,
        redirect,
      });
      if (redirect) {
        setRedirectLeft(REDIRECT_MS);
        const current = readGate(storage());
        if (current) writeGate(storage(), { ...current, pendingFollow: false });
      }
      return;
    }
    if (result.status === "not_following") {
      setPhase({
        name: "not_following",
        username: result.username || fallbackUser,
        throttled: result.throttled,
      });
      return;
    }
    if (result.status === "not_found" || result.status === "invalid" || result.status === "rate_limited") {
      setPhase({ name: "error", code: result.status });
      return;
    }
    setPhase({ name: "error", code: "unavailable" });
  }

  async function run(raw: string, force: boolean) {
    const nextId = ++requestRef.current;
    loopRef.current += 1;
    const username = parseUsername(raw);
    if (!username.ok) {
      setPhase({ name: "error", code: "invalid" });
      return;
    }
    const current = readGate(storage());
    remember(username.username, force ? current?.pendingFollow === true : false);
    setPhase({ name: "verifying", username: username.username });
    const started = Date.now();
    try {
      const result = await fetchCheck(username.username, force);
      const elapsed = Date.now() - started;
      if (elapsed < 700) {
        await new Promise((resolve) => setTimeout(resolve, 700 - elapsed));
      }
      if (nextId !== requestRef.current) return;
      applyResult(result, username.username, false);
    } catch {
      if (nextId !== requestRef.current) return;
      setPhase({ name: "error", code: "unavailable" });
    }
  }

  async function resume(session: StoredGate, id: number) {
    setLang(session.lang);
    setValue(session.username);
    setPhase({
      name: "verifying",
      username: session.username,
      resume: session.pendingFollow,
    });
    const outcome = await retryFollowCheck({
      delays: session.pendingFollow ? RETURN_RETRY_DELAYS_MS : [0],
      sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
      cancelled: () => id !== loopRef.current,
      check: async () => {
        try {
          const result = await fetchCheck(session.username, true);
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
      applyResult(outcome.result, session.username, true, session.lang);
      return;
    }
    if (outcome.kind === "stop") {
      applyResult(outcome.result, session.username, false);
      return;
    }
    if (outcome.result.status === "not_following") {
      applyResult(outcome.result, session.username, false);
      return;
    }
    setPhase({ name: "error", code: "unavailable" });
  }

  useEffect(() => {
    const saved = readGate(storage());
    if (saved) {
      const id = ++loopRef.current;
      void resume(saved, id);
    }

    let returnTimer = 0;
    const onReturn = () => {
      if (document.visibilityState === "hidden") return;
      const session = readGate(storage());
      if (!session?.pendingFollow) return;
      window.clearTimeout(returnTimer);
      returnTimer = window.setTimeout(() => {
        const id = ++loopRef.current;
        void resume(session, id);
      }, 200);
    };
    document.addEventListener("visibilitychange", onReturn);
    window.addEventListener("pageshow", onReturn);
    window.addEventListener("focus", onReturn);
    return () => {
      loopRef.current += 1;
      window.clearTimeout(returnTimer);
      document.removeEventListener("visibilitychange", onReturn);
      window.removeEventListener("pageshow", onReturn);
      window.removeEventListener("focus", onReturn);
    };
    // Resume once on load, then whenever the page is shown again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const activeUsername =
    phase.name === "verifying" ||
    phase.name === "not_following" ||
    phase.name === "unlocked"
      ? phase.username
      : parsed.ok
        ? parsed.username
        : "";

  return (
    <div className="page" data-result={phase.name === "form" || phase.name === "error" ? "false" : "true"}>
      <header className="top">
        <div className="brand">
          <Mark />
          <div>
            <strong>AI Agent Manager</strong>
            <span>
              {text(lang, "headerKicker")}
              <br />
              {text(lang, "headerName")}
            </span>
          </div>
        </div>
        <div className="lang" role="group" aria-label={text(lang, "langLabel")}>
          {LANGS.map((code) => (
            <button
              key={code}
              type="button"
              aria-pressed={lang === code}
              onClick={() => {
              setLang(code);
              setExamLang(code);
              const current = readGate(storage());
              if (current) writeGate(storage(), { ...current, lang: code });
            }}
            >
              {code.toUpperCase()}
            </button>
          ))}
        </div>
      </header>

      <div className="shell">
        <section className="intro">
          <p className="badge">
            <i />
            {text(lang, "badge")}
          </p>
          <h1>
            <span>{text(lang, "titleBefore")}</span>
            <span className="product">AI Agent Manager</span>
            <span>
              {text(lang, "titleAfter")} <em>{text(lang, "titleEm")}</em>
            </span>
          </h1>
          <p className="lead lead-full">{text(lang, "lead", vars)}</p>
          <p className="lead lead-short">{text(lang, "leadShort", vars)}</p>
          {previewUser ? (
            <p className="preview">{text(lang, "preview", { user: previewUser })}</p>
          ) : null}
        </section>

        <section className="panel" data-phase={phase.name} aria-live="polite" ref={panelRef}>
          <div className="card">
            {phase.name === "form" || phase.name === "error" ? (
              <form
                id="gate-form"
                onSubmit={(event) => {
                  event.preventDefault();
                  void run(value, false);
                }}
              >
                <label className="field" htmlFor={fieldId}>
                  {text(lang, "usernameLabel")}
                </label>
                <input
                  id={fieldId}
                  name="username"
                  value={value}
                  placeholder={text(lang, "placeholder")}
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
                    if (phase.name === "error") setPhase({ name: "form" });
                  }}
                  onChange={(event) => {
                    setValue(event.target.value.replace(/^@+/, ""));
                    if (phase.name === "error") setPhase({ name: "form" });
                  }}
                />
                <p className={showHint ? "hint" : "hint quiet"}>
                  {showHint ? text(lang, "hint", { user: parsed.username }) : "\u00a0"}
                </p>
                {phase.name === "error" ? (
                  <p className="message" role="alert">
                    {text(
                    lang,
                    phase.code === "not_found"
                      ? "notFound"
                      : phase.code === "rate_limited"
                        ? "rateLimited"
                        : phase.code,
                  )}
                  </p>
                ) : null}
                <div className="dock">
                  <button className="button" type="submit">
                    {text(lang, "submit")}
                    <span aria-hidden="true">→</span>
                  </button>
                </div>
              </form>
            ) : null}

            {phase.name === "verifying" ? (
              <div className="stack" aria-busy="true">
                <p className="eyebrow">
                  <span className="spinner" aria-hidden="true" />
                  {text(lang, "verifying")}
                </p>
                <div className="relate" aria-hidden="true">
                  <span>
                    <b>{activeUsername.slice(0, 1).toUpperCase()}</b>@{activeUsername}
                  </span>
                  <i />
                  <span>
                    <b>IR</b>@{TARGET_USERNAME}
                  </span>
                </div>
                <p className="checking">
                  {phase.resume
                    ? text(lang, "checkingFollow")
                    : text(lang, "checking", { user: phase.username, ...vars })}
                </p>
                <div className="skeleton" />
                <div className="skeleton short" />
                <ul className="rows">
                  <li data-state="busy">{text(lang, "rowExists")}</li>
                  <li>{text(lang, "rowFollow")}</li>
                  <li>{text(lang, "rowUnlock")}</li>
                </ul>
              </div>
            ) : null}

            {phase.name === "not_following" ? (
              <div className="stack">
                <div className="warn" aria-hidden="true">
                  !
                </div>
                <h2>{text(lang, "notFollowingTitle")}</h2>
                <p className="copy">
                  {text(lang, "notFollowingBody", vars)}
                </p>
                <div className="profile">
                  <span className="avatar" aria-hidden="true">
                    IR
                  </span>
                  <span>
                    <strong>
                      Ismael Ramírez <i className="verified">✓</i>
                    </strong>
                    <small>
                      @{TARGET_USERNAME} · {text(lang, "role")}
                    </small>
                  </span>
                </div>
                <p className="note">{text(lang, "returnHint")}</p>
                <button
                  className="button button-ghost"
                  type="button"
                  onClick={() => void run(phase.username, true)}
                >
                  {text(lang, "recheck")}
                </button>
                {phase.throttled ? (
                  <p className="note">{text(lang, "throttled")}</p>
                ) : (
                  <p className="note">{text(lang, "followNote")}</p>
                )}
                <button
                  className="text-button"
                  type="button"
                  onClick={() => {
                    clearGate(storage());
                    setPhase({ name: "form" });
                  }}
                >
                  {text(lang, "edit")}
                </button>
              </div>
            ) : null}

            {phase.name === "unlocked" ? (
              <div className="stack">
                <div className="success" aria-hidden="true">
                  <svg viewBox="0 0 32 32">
                    <path
                      d="M8 16.5 13 21.5 24 10.5"
                      fill="none"
                      stroke="#04241c"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
                <h2>{text(lang, "unlockedTitle")}</h2>
                <p className="copy">
                  {text(lang, "follows", { user: phase.username, ...vars })}
                </p>
                <p className="field" id="exam-label">
                  {text(lang, "choose")}
                </p>
                <div className="exams" role="radiogroup" aria-labelledby="exam-label">
                  {EXAMS.map((exam) => (
                    <button
                      key={exam.id}
                      type="button"
                      role="radio"
                      aria-checked={examLang === exam.id}
                      data-selected={examLang === exam.id}
                      onClick={() => setExamLang(exam.id)}
                    >
                      <span aria-hidden="true">{exam.flag}</span>
                      {exam.id.toUpperCase()}
                      <small>{exam.label}</small>
                    </button>
                  ))}
                </div>
                <p className="applied">{text(lang, "applied")}</p>
                <p className="note">{text(lang, "continueNote")}</p>
              </div>
            ) : null}

            <Steps lang={lang} phase={phase.name} />
            {phase.name === "form" || phase.name === "error" ? null : (
            <div className="dock">
              {phase.name === "verifying" ? (
                <button className="button" type="button" disabled aria-busy="true">
                  <span className="spinner light" aria-hidden="true" />
                  {phase.resume ? text(lang, "checkingFollow") : text(lang, "verifying")}
                </button>
              ) : null}
              {phase.name === "not_following" ? (
                <a
                  className="button"
                  href={FOLLOW_URL}
                  target="_blank"
                  rel="noopener"
                  onClick={() => remember(phase.username, true)}
                >
                  {text(lang, "followCta", vars)}
                </a>
              ) : null}
              {phase.name === "unlocked" ? (
                <>
                  {phase.redirect ? (
                    <div className="redirect" role="status">
                      <p>
                        {text(lang, "sending", {
                          seconds: String(Math.max(1, Math.ceil(redirectLeft / 1000))),
                        })}
                      </p>
                      <div
                        className="redirect-track"
                        aria-hidden="true"
                      >
                        <span
                          style={{
                            width: `${Math.min(100, ((REDIRECT_MS - redirectLeft) / REDIRECT_MS) * 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                  ) : null}
                  <a className="button button-mint" href={phase.checkout[examLang]}>
                    {phase.redirect ? text(lang, "goNow") : text(lang, "claim")}
                    <span aria-hidden="true">→</span>
                  </a>
                </>
              ) : null}
            </div>
            )}
          </div>
        </section>
      </div>

      <footer className="foot">
        <p>{text(lang, "terms")}</p>
        <p>{text(lang, "privacy")}</p>
        <p>
          {text(lang, "footer")}
          <a href={CERTIPROF_URL} target="_blank" rel="noopener">
            CertiProf
          </a>
        </p>
        <p className="credit-line">
          {text(lang, "creditBefore")}{" "}
          <a href={PROFILE_URL} target="_blank" rel="noopener">
            @{TARGET_USERNAME}
          </a>{" "}
          {text(lang, "creditAfter")}
          <span aria-hidden="true"> · </span>
          <a
            href="https://github.com/isanrase/ai-agent-manager-access"
            target="_blank"
            rel="noopener"
          >
            {text(lang, "viewCode")}
          </a>
        </p>
      </footer>
    </div>
  );
}

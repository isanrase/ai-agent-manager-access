"use client";

import { useEffect, useRef, useState } from "react";

import { text, type Lang } from "@/components/copy";
import { PROFILE_URL, TARGET_USERNAME } from "@/lib/brand";
import { moveStory, STORY_STEPS, storyStepName } from "@/lib/story-flow";

const LANGS: { id: Lang; key: "langEnglish" | "langSpanish" | "langPortuguese" }[] = [
  { id: "en", key: "langEnglish" },
  { id: "es", key: "langSpanish" },
  { id: "pt", key: "langPortuguese" },
];

function postView(language: Lang | null, step: string) {
  void fetch("/api/event", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ event: "story_view", language, step, referrer: document.referrer }),
    keepalive: true,
  }).catch(() => {});
}

export function Gate() {
  const [lang, setLang] = useState<Lang | null>(null);
  const [step, setStep] = useState(0);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const copyLang: Lang = lang ?? "en";

  useEffect(() => {
    document.documentElement.lang = copyLang === "pt" ? "pt" : copyLang;
    document.documentElement.dataset.ready = "true";
  }, [copyLang]);

  useEffect(() => {
    postView(lang, storyStepName(step));
  }, [step, lang]);

  function choose(next: Lang) {
    setLang(next);
    setStep(1);
  }

  function go(direction: -1 | 1) {
    setStep(moveStory(step, direction, { languageChosen: lang !== null }));
  }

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
          if (step === 0) return;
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
              <p className="brand-mark">AI Agent Manager</p>
              <div className="choices">
                {LANGS.map((item) => (
                  <button key={item.id} type="button" onClick={() => choose(item.id)}>
                    {text("en", item.key)}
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
            <section className="slide slide-invite">
              <p className="kicker">{text(copyLang, "storyInviteKicker")}</p>
              <h1>{text(copyLang, "storyInviteTitle")}</h1>
              <p className="body">{text(copyLang, "storyInviteBody")}</p>
            </section>
          ) : null}

          {step === 3 && lang ? (
            <section className="slide slide-exam">
              <p className="kicker">{text(copyLang, "storyExamKicker")}</p>
              <h1>{text(copyLang, "storyExamTitle")}</h1>
              <p className="body">{text(copyLang, "storyExamBody")}</p>
              <a className="button button-cta" href={`/api/go?lang=${lang}`}>
                {text(copyLang, "storyExamCta")}
              </a>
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

        {step > 0 ? (
          <div className="hits" aria-hidden="true">
            <button type="button" className="hit" tabIndex={-1} onClick={() => go(-1)} />
            <button type="button" className="hit" tabIndex={-1} onClick={() => go(1)} />
          </div>
        ) : null}

        {step > 0 ? (
          <div className="nav">
            <button type="button" className="text-button" onClick={() => go(-1)}>
              {text(copyLang, "storyBack")}
            </button>
            {step < 3 ? (
              <button type="button" className="button button-next" onClick={() => go(1)}>
                {text(copyLang, "storyNext")}
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}

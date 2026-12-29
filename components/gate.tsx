"use client";

import { useEffect, useRef, useState } from "react";

import { BrandHeader, FeatureBadge, Kinetic } from "@/components/brand";
import { documentLang, text, type Lang } from "@/components/copy";
import { LANG_STORAGE_KEY } from "@/components/error-copy";
import { Shield, ShieldBackdrop } from "@/components/shield";
import { withBase } from "@/lib/public-path";
import { moveStory, STORY_STEPS, storyStepName } from "@/lib/story-flow";

const LANGS: { id: Lang; key: "langEnglish" | "langSpanish" | "langPortuguese" }[] = [
  { id: "en", key: "langEnglish" },
  { id: "es", key: "langSpanish" },
  { id: "pt", key: "langPortuguese" },
];

/** American English is highlighted first on the language screen. */
const DEFAULT_LANG: Lang = "en";

function postView(language: Lang | null, step: string) {
  void fetch(withBase("/api/event"), {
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
    document.documentElement.lang = documentLang(lang);
    document.documentElement.dataset.ready = "true";
  }, [lang]);

  useEffect(() => {
    postView(lang, storyStepName(step));
  }, [step, lang]);

  function choose(next: Lang) {
    try {
      window.sessionStorage.setItem(LANG_STORAGE_KEY, next);
    } catch {}
    setLang(next);
    setStep(1);
  }

  function go(direction: -1 | 1) {
    setStep(moveStory(step, direction, { languageChosen: lang !== null }));
  }

  return (
    <div className="stage">
      <div
        className="phone sh"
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
        <ShieldBackdrop />

        <div className="bars" role="tablist" aria-label={text(copyLang, "storyProgress")}>
          {STORY_STEPS.map((name, index) => (
            <span key={name} data-state={index < step ? "done" : index === step ? "current" : "todo"} />
          ))}
        </div>

        <BrandHeader />

        <div className="track sh-track" key={step}>
          {step === 0 ? (
            <section className="slide sh-slide sh-lang" aria-labelledby="lang-title">
              <p className="kicker sh-kicker">{text("en", "storyLangKicker")}</p>
              <Kinetic id="lang-title" className="sh-title sh-title-xl" value={text("en", "storyLangTitle")} />
              <div className="choices sh-choices" role="group" aria-labelledby="lang-title">
                {LANGS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={item.id === DEFAULT_LANG}
                    data-default={item.id === DEFAULT_LANG ? "true" : undefined}
                    onClick={() => choose(item.id)}
                  >
                    {text("en", item.key)}
                  </button>
                ))}
              </div>
              <Shield mark="ai" className="sh-shield-sm" />
            </section>
          ) : null}

          {step === 1 ? (
            <section className="slide sh-slide sh-about">
              <Shield mark="check" className="sh-shield-md" />
              <p className="kicker sh-kicker">{text(copyLang, "storyAboutKicker")}</p>
              <Kinetic className="sh-title" value={text(copyLang, "storyAboutTitle")} />
              <ul className="sh-chips">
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
              <FeatureBadge kind="ansi" lang={copyLang} />
            </section>
          ) : null}

          {step === 2 ? (
            <section className="slide sh-slide sh-invite">
              <p className="kicker sh-kicker">{text(copyLang, "storyInviteKicker")}</p>
              <Kinetic className="sh-title sh-title-xl" value={text(copyLang, "storyInviteTitle")} />
              <p className="body sh-body">{text(copyLang, "storyInviteBody")}</p>
              <FeatureBadge kind="itcc" lang={copyLang} />
            </section>
          ) : null}

          {step === 3 && lang ? (
            <section className="slide sh-slide sh-exam">
              <Shield mark="check" className="sh-shield-lg" />
              <p className="kicker sh-kicker">{text(copyLang, "storyExamKicker")}</p>
              <Kinetic className="sh-title sh-title-xl" value={text(copyLang, "storyExamTitle")} />
              <p className="body sh-body">{text(copyLang, "storyExamBody")}</p>
              <a className="button button-cta sh-cta" href={withBase("/api/go?lang=" + lang)}>
                {text(copyLang, "storyExamCta")}
              </a>
            </section>
          ) : null}

          {step > 0 ? (
            <div className="hits" aria-hidden="true">
              <button type="button" className="hit" tabIndex={-1} onClick={() => go(-1)} />
              <button type="button" className="hit" tabIndex={-1} onClick={() => go(1)} />
            </div>
          ) : null}
        </div>

        {step > 0 ? (
          <div className={step === 2 ? "nav sh-nav nav-single" : "nav sh-nav"}>
            {step === 2 ? null : (
              <button type="button" className="text-button" onClick={() => go(-1)}>
                {text(copyLang, "storyBack")}
              </button>
            )}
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

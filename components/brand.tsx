import Image from "next/image";
import type { CSSProperties, ElementType } from "react";

import { plain, text, type Lang } from "@/components/copy";
import { withBase } from "@/lib/public-path";

/** CertiProf header mark: first element on every screen. */
export function BrandHeader() {
  return (
    <header className="sh-header">
      <span className="sh-pill">
        <Image
          src="/brand/certiprof-logo-white.png"
          alt="CertiProf"
          width={720}
          height={143}
          priority
          className="sh-pill-logo"
        />
      </span>
    </header>
  );
}

/** Featured credibility badge (ANSI on screen 2, ITCC on screen 3). */
export function FeatureBadge({ kind, lang }: { kind: "ansi" | "itcc"; lang: Lang }) {
  const ansi = kind === "ansi";
  return (
    <figure className={"sh-badge sh-badge-" + kind}>
      <Image
        src={withBase(ansi ? "/brand/ansi-member-white.svg" : "/brand/itcc-member-white.svg")}
        alt={text(lang, ansi ? "trustAnsiAlt" : "trustItccAlt")}
        width={ansi ? 272 : 166}
        height={112}
        unoptimized
        className="sh-badge-logo"
      />
      <figcaption>{text(lang, ansi ? "badgeAnsi" : "badgeItcc")}</figcaption>
    </figure>
  );
}

/** Kinetic headline: each word pops in from the right; the "*" word is large, solid cyan and rises. */
export function Kinetic({
  value,
  as,
  className,
  id,
}: {
  value: string;
  as?: ElementType;
  className?: string;
  id?: string;
}) {
  const Tag = as ?? "h1";
  const words = value.split(" ").filter(Boolean);
  return (
    <Tag id={id} className={["kin", className].filter(Boolean).join(" ")} aria-label={plain(value)}>
      {words.map((word, index) => {
        const big = word.startsWith("*");
        return (
          <span
            key={index + word}
            aria-hidden="true"
            className={big ? "kw kw-big" : "kw"}
            style={{ "--i": index } as CSSProperties}
          >
            {big ? word.slice(1) : word}
          </span>
        );
      })}
    </Tag>
  );
}

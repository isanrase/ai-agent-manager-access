import { useId } from "react";

export type ShieldMark = "ai" | "check" | "alert" | "404";

/** Perspective neon grid, horizon line and soft glow. Purely decorative. */
export function ShieldBackdrop() {
  return (
    <div className="sh-backdrop" aria-hidden="true">
      <div className="sh-sky" />
      <div className="sh-horizon" />
      <div className="sh-floor">
        <div className="sh-grid" />
      </div>
    </div>
  );
}

/** Floating glass shield with a scanning beam. */
export function Shield({ mark, className }: { mark: ShieldMark; className?: string }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const fill = "shf" + id;
  const edge = "she" + id;
  const clip = "shc" + id;
  return (
    <div className={["sh-shield", className].filter(Boolean).join(" ")} aria-hidden="true">
      <svg viewBox="0 0 100 115">
        <defs>
          <linearGradient id={fill} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="rgba(255,255,255,0.34)" />
            <stop offset="0.5" stopColor="rgba(20,196,237,0.16)" />
            <stop offset="1" stopColor="rgba(0,59,200,0.5)" />
          </linearGradient>
          <linearGradient id={edge} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#7FE6FF" />
            <stop offset="1" stopColor="#003BC8" />
          </linearGradient>
          <clipPath id={clip}>
            <path d="M50 3 L92 18 V55 C92 83 72 102 50 112 C28 102 8 83 8 55 V18 Z" />
          </clipPath>
        </defs>
        <path
          d="M50 3 L92 18 V55 C92 83 72 102 50 112 C28 102 8 83 8 55 V18 Z"
          fill={"url(#" + fill + ")"}
          stroke={"url(#" + edge + ")"}
          strokeWidth="1.6"
        />
        <path
          d="M50 14 L82 25 V55 C82 77 67 92 50 100 C33 92 18 77 18 55 V25 Z"
          fill="none"
          stroke="rgba(127,230,255,0.35)"
          strokeWidth="0.8"
        />
        <g clipPath={"url(#" + clip + ")"}>
          <rect className="sh-beam" x="0" y="0" width="100" height="4" fill="rgba(127,230,255,0.9)" />
        </g>
        {mark === "check" ? (
          <path className="sh-check" d="M33 58 l11 11 l23 -25" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
        ) : null}
        {mark === "ai" ? (
          <text x="50" y="66" textAnchor="middle" fontFamily="var(--font-sans), Poppins, sans-serif" fontWeight="700" fontSize="22" fill="#fff">
            AI
          </text>
        ) : null}
        {mark === "alert" ? (
          <text x="50" y="70" textAnchor="middle" fontFamily="var(--font-sans), Poppins, sans-serif" fontWeight="700" fontSize="34" fill="#fff">
            !
          </text>
        ) : null}
        {mark === "404" ? (
          <text x="50" y="65" textAnchor="middle" fontFamily="var(--font-sans), Poppins, sans-serif" fontWeight="700" fontSize="20" fill="#fff">
            404
          </text>
        ) : null}
      </svg>
    </div>
  );
}

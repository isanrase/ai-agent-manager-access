"use client";

import { PROFILE_URL, TARGET_USERNAME } from "@/lib/brand";
import { text } from "@/components/copy";

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="stage">
      <section className="phone" style={{ padding: 24, justifyContent: "center", display: "flex", flexDirection: "column", gap: 12 }}>
        <h1>Something went wrong</h1>
        <p>Please try again in a moment.</p>
        <button className="button" type="button" onClick={() => reset()}>
          Try again
        </button>
        <p className="credit">
          {text("en", "creditBefore")}{" "}
          <a href={PROFILE_URL} target="_blank" rel="noopener">
            @{TARGET_USERNAME}
          </a>{" "}
          {text("en", "creditAfter")}
          <span aria-hidden="true"> · </span>
          <a
            href="https://github.com/isanrase/ai-agent-manager-access"
            target="_blank"
            rel="noopener"
          >
            {text("en", "viewCode")}
          </a>
        </p>
      </section>
    </main>
  );
}

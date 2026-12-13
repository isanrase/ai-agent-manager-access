import { describe, expect, it } from "vitest";

import { storyLogLine } from "@/lib/story-log";

describe("story log", () => {
  it("records a story view with language and a query-free referrer", () => {
    const line = storyLogLine({
      event: "story_view",
      language: "es",
      step: "about",
      referrer: "https://x.com/xIsmaelRamirez?s=21",
    });
    expect(line).toBe(
      JSON.stringify({
        event: "story_view",
        language: "es",
        referrer: "https://x.com/xIsmaelRamirez",
        step: "about",
      }),
    );
  });

  it("records a checkout tap without a checkout url", () => {
    expect(storyLogLine({ event: "check_result", language: "pt", result: "following" })).toBeNull();
    const click = storyLogLine({ event: "checkout_click", language: "en", step: "exam" });
    expect(click).toContain('"event":"checkout_click"');
    expect(click).not.toContain("cart");
  });

  it("rejects unknown events", () => {
    expect(storyLogLine({ event: "page_view", step: "about" })).toBeNull();
  });
});

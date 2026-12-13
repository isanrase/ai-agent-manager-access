import { describe, expect, it } from "vitest";

import { moveStory, storyStepName } from "@/lib/story-flow";

describe("story flow", () => {
  it("stays on language until one is chosen, then moves forward and back", () => {
    expect(moveStory(0, 1, { languageChosen: false })).toBe(0);
    expect(moveStory(0, 1, { languageChosen: true })).toBe(1);
    expect(moveStory(1, 1, { languageChosen: true })).toBe(2);
    expect(moveStory(2, -1, { languageChosen: true })).toBe(1);
    expect(moveStory(0, -1, { languageChosen: true })).toBe(0);
  });

  it("opens the exam from the invitation with no follow lock", () => {
    expect(moveStory(2, 1, { languageChosen: true })).toBe(3);
    expect(storyStepName(3)).toBe("exam");
  });

  it("does not walk past the last screen", () => {
    expect(moveStory(3, 1, { languageChosen: true })).toBe(3);
    expect(moveStory(3, -1, { languageChosen: true })).toBe(2);
  });
});

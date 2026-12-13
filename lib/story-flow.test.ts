import { describe, expect, it } from "vitest";

import { moveStory, storyStepName } from "@/lib/story-flow";

const open = { verified: false, languageChosen: true };
const lockedLang = { verified: false, languageChosen: false };
const verified = { verified: true, languageChosen: true };

describe("story flow", () => {
  it("stays on language until one is chosen", () => {
    expect(moveStory(0, 1, lockedLang)).toBe(0);
    expect(moveStory(0, 1, open)).toBe(1);
  });

  it("moves through the story and back", () => {
    expect(moveStory(1, 1, open)).toBe(2);
    expect(moveStory(2, -1, open)).toBe(1);
    expect(moveStory(0, -1, open)).toBe(0);
  });

  it("does not open the exam until the follow check succeeds", () => {
    expect(moveStory(2, 1, open)).toBe(2);
    expect(moveStory(2, 1, verified)).toBe(3);
    expect(storyStepName(3)).toBe("exam");
  });

  it("does not walk past the last screen", () => {
    expect(moveStory(3, 1, verified)).toBe(3);
    expect(moveStory(3, -1, verified)).toBe(2);
  });
});

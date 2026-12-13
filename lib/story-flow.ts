export const STORY_STEPS = ["language", "about", "invite", "exam"] as const;

export type StoryStep = (typeof STORY_STEPS)[number];

export type StoryMove = {
  languageChosen: boolean;
};

/** Next and back. The exam screen is open once a language is chosen. */
export function moveStory(step: number, direction: -1 | 1, gate: StoryMove): number {
  const last = STORY_STEPS.length - 1;
  const current = Math.max(0, Math.min(last, Math.trunc(step)));
  if (direction < 0) return Math.max(0, current - 1);
  if (current === 0 && !gate.languageChosen) return 0;
  return Math.min(last, current + 1);
}

export function storyStepName(step: number): StoryStep {
  return STORY_STEPS[Math.max(0, Math.min(STORY_STEPS.length - 1, Math.trunc(step)))] ?? "language";
}

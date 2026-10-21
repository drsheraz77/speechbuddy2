import { describe, expect, it } from "vitest";
import { STORIES } from "../client/src/data/stories";
import { isStoryAnswerCorrect, getStoryCompletionMessage } from "../client/src/pages/StoryMode";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("Story Mode", () => {
  it("offers three short interactive stories with unique ids", () => {
    expect(STORIES).toHaveLength(3);
    expect(new Set(STORIES.map((story) => story.id)).size).toBe(STORIES.length);
    expect(STORIES.every((story) => story.steps.length === 5)).toBe(true);
  });

  it("includes listen, picture, repetition, and comprehension steps", () => {
    const types = new Set(STORIES.flatMap((story) => story.steps.map((step) => step.type)));
    expect(types).toEqual(new Set(["listen", "picture", "repeat", "comprehension"]));
  });

  it("keeps answer choices internally consistent", () => {
    const choiceSteps = STORIES.flatMap((story) => story.steps).filter((step) => step.options);
    expect(choiceSteps.length).toBeGreaterThanOrEqual(6);
    expect(choiceSteps.every((step) => step.answer && step.options?.includes(step.answer))).toBe(true);
  });

  it("handles missing, incorrect, and correct answers deterministically", () => {
    expect(isStoryAnswerCorrect("🌲 Tree", null)).toBe(false);
    expect(isStoryAnswerCorrect("🌲 Tree", "🏠 House")).toBe(false);
    expect(isStoryAnswerCorrect("🌲 Tree", "🌲 Tree")).toBe(true);
    expect(isStoryAnswerCorrect(undefined, null)).toBe(true);
    expect(getStoryCompletionMessage()).toContain("Story complete");
  });

  it("registers and links the Story Mode route", () => {
    const app = readFileSync(resolve(process.cwd(), "client/src/App.tsx"), "utf8");
    const home = readFileSync(resolve(process.cwd(), "client/src/pages/Home.tsx"), "utf8");
    const navigation = readFileSync(resolve(process.cwd(), "client/src/components/PriorityNavigation.tsx"), "utf8");
    const lessons = readFileSync(resolve(process.cwd(), "client/src/pages/Lessons.tsx"), "utf8");
    expect(app).toContain('<Route path="/stories" component={StoryMode} />');
    expect(home).toContain("PriorityNavigation");
    expect(navigation).toContain('href: "/stories"');
    expect(lessons).toContain('href="/stories"');
  });
});

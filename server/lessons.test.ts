import { describe, expect, it } from "vitest";
import { LESSONS } from "../client/src/data/lessons";

describe("lesson library", () => {
  it("offers twelve distinct, short guided lessons", () => {
    expect(LESSONS).toHaveLength(12);
    expect(new Set(LESSONS.map((lesson) => lesson.id)).size).toBe(LESSONS.length);
    expect(LESSONS.every((lesson) => lesson.steps.length === 3)).toBe(true);
  });

  it("includes interaction checks with answers where options are shown", () => {
    const optionSteps = LESSONS.flatMap((lesson) => lesson.steps).filter((step) => step.options);
    expect(optionSteps.length).toBeGreaterThanOrEqual(6);
    expect(optionSteps.every((step) => step.answer && step.options?.includes(step.answer))).toBe(true);
  });
});

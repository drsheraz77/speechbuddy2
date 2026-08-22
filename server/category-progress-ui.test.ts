import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(import.meta.dirname, "..");
const exercisesPage = readFileSync(resolve(root, "client/src/pages/Exercises.tsx"), "utf8");
const progressPage = readFileSync(resolve(root, "client/src/pages/Progress.tsx"), "utf8");

describe("category completion bar UI", () => {
  it("shows a percentage bar on every web exercise hub card", () => {
    expect(exercisesPage).toContain('animate={{ width: completedKeys.includes(card.id) ? "100%" : "0%" }}');
    expect(exercisesPage).toContain('completedKeys.includes(card.id) ? "100%" : "0%"');
  });

  it("shows a labelled percentage bar for every checklist category", () => {
    expect(progressPage).toContain("const categoryPercent = complete ? 100 : 0;");
    expect(progressPage).toContain("style={{ width: `${categoryPercent}%` }}");
    expect(progressPage).toContain("EXERCISE_PROGRESS_CARDS.map");
  });
});

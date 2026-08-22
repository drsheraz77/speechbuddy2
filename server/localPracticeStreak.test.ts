import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(import.meta.dirname, "..");
const progressSource = readFileSync(resolve(root, "client/src/pages/LocalPracticeProgress.tsx"), "utf8");

describe("local practice streak badges", () => {
  it("renders a local streak summary, progress indicator, and all practice day badge milestones", () => {
    expect(progressSource).toContain("Local practice streak");
    expect(progressSource).toContain("aria-label=\"Local practice streak progress\"");
    expect(progressSource).toContain("Practice day badges");
    expect(progressSource).toContain("LOCAL_PRACTICE_STREAK_MILESTONES");
  });

  it("states that badges celebrate participation rather than speech ability", () => {
    expect(progressSource).toContain("do not measure speech ability");
  });
});

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { ACHIEVEMENT_BADGES, achievementPercent, earnedAchievementIds } from "../client/src/data/achievements";

const root = resolve(import.meta.dirname, "..");
const page = readFileSync(resolve(root, "client/src/pages/Achievements.tsx"), "utf8");
const app = readFileSync(resolve(root, "client/src/App.tsx"), "utf8");
const nav = readFileSync(resolve(root, "client/src/components/PriorityNavigation.tsx"), "utf8");

describe("Achievements dashboard", () => {
  it("calculates streak, exercise, and local-practice badges", () => {
    const earned = earnedAchievementIds({ streak: 7, completedExercises: ["rhyming", "pictures"], practiceMoments: 5 });
    expect(earned).toEqual(new Set(["streak-3", "streak-7", "exercise-rhyming", "exercise-pictures", "practice-5"]));
    expect(achievementPercent(5, ACHIEVEMENT_BADGES.length)).toBe(50);
    expect(achievementPercent(0)).toBe(0);
  });

  it("keeps locked badges visible and does not treat them as earned", () => {
    const earned = earnedAchievementIds({ streak: 0, completedExercises: [], practiceMoments: 0 });
    expect(earned.size).toBe(0);
    expect(ACHIEVEMENT_BADGES.length).toBeGreaterThanOrEqual(10);
    expect(page).toContain("All achievements");
    expect(page).toContain("Collected");
    expect(page).toContain("Next:");
  });

  it("registers the route and keeps the dashboard non-diagnostic", () => {
    expect(app).toContain('path="/achievements"');
    expect(nav).toContain("Achievements");
    expect(page).toContain("does not use badges to score, diagnose, or rank");
    expect(page).toContain("Guest achievements stay on this device");
    expect(page).toContain("Daily Challenge badges");
    expect(page).toContain("New badge unlocked!");
    expect(page).toContain("reducedCelebrations");
    expect(page).toContain("readCelebrationSoundMuted");
    expect(page).not.toContain("accuracy score");
  });
});

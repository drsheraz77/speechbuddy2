import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(import.meta.dirname, "..");
const dashboard = readFileSync(resolve(root, "client/src/pages/ProgressDashboard.tsx"), "utf8");
const app = readFileSync(resolve(root, "client/src/App.tsx"), "utf8");
const home = readFileSync(resolve(root, "client/src/pages/Home.tsx"), "utf8");
const exercises = readFileSync(resolve(root, "client/src/pages/Exercises.tsx"), "utf8");

describe("dedicated progress dashboard", () => {
  it("exposes a dashboard route and Home navigation entry", () => {
    expect(app).toContain('path="/dashboard"');
    expect(app).toContain("ProgressDashboard");
    expect(home).toContain('href="/dashboard"');
    expect(home).toContain("My Dashboard");
  });

  it("renders at-a-glance overall, category, streak, reward, and recent-practice summaries", () => {
    expect(dashboard).toContain("OVERALL EXERCISE JOURNEY");
    expect(dashboard).toContain("Category progress");
    expect(dashboard).toContain("STREAK MOMENTUM");
    expect(dashboard).toContain("Rewards unlocked");
    expect(dashboard).toContain("RECENT VOICE PRACTICE");
    expect(dashboard).toContain("exerciseProgress.get");
  });

  it("routes Continue Learning to the first unfinished category and falls back to lessons", () => {
    expect(dashboard).toContain("CATEGORY_CARDS.find");
    expect(dashboard).toContain("`/exercises?category=${nextCategory.key}`");
    expect(dashboard).toContain(': "/lessons"');
    expect(dashboard).toContain("Continue Learning");
    expect(exercises).toContain('new URLSearchParams(window.location.search).get("category")');
    expect(exercises).toContain("setActiveExercise(requestedCategory as ExerciseProgressKey)");
  });
});

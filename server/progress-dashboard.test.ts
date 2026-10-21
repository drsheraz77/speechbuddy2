import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(import.meta.dirname, "..");
const dashboard = readFileSync(resolve(root, "client/src/pages/ProgressDashboard.tsx"), "utf8");
const app = readFileSync(resolve(root, "client/src/App.tsx"), "utf8");
const home = readFileSync(resolve(root, "client/src/pages/Home.tsx"), "utf8");
const navigation = readFileSync(resolve(root, "client/src/components/PriorityNavigation.tsx"), "utf8");
const exercises = readFileSync(resolve(root, "client/src/pages/Exercises.tsx"), "utf8");

describe("dedicated progress dashboard", () => {
  it("exposes a dashboard route and Home navigation entry", () => {
    expect(app).toContain('path="/dashboard"');
    expect(app).toContain("ProgressDashboard");
    expect(home).toContain("PriorityNavigation");
    expect(navigation).toContain('href: "/dashboard"');
    expect(navigation).toContain("My Dashboard");
  });

  it("renders at-a-glance overall, category, local-practice, and recent-activity summaries", () => {
    expect(dashboard).toContain("ACTIVITY SETS");
    expect(dashboard).toContain("Exercise status");
    expect(dashboard).toContain("PARENT-GUIDED PRACTICE");
    expect(dashboard).toContain("RECENT LOCAL ACTIVITY");
    expect(dashboard).toContain("exerciseProgress.get");
    expect(dashboard).toContain("readLocalPracticeState");
    expect(dashboard).toContain("localPracticeStreak");
  });

  it("routes Continue Learning to the first unfinished category and falls back to lessons", () => {
    expect(dashboard).toContain("CATEGORY_CARDS.find");
    expect(dashboard).toContain("`/exercises?category=${nextCategory.key}`");
    expect(dashboard).toContain(': "/lessons"');
    expect(dashboard).toContain("Continue Learning");
    expect(exercises).toContain('new URLSearchParams(window.location.search).get("category")');
    expect(exercises).toContain("setActiveExercise(requestedCategory as ExerciseProgressKey)");
  });

  it("keeps completion and local practice data non-diagnostic and usable for guests", () => {
    expect(dashboard).toContain("Guest progress stays on this device");
    expect(dashboard).toContain("Completion is about finishing a practice set, not speech ability.");
    expect(dashboard).toContain("These are private practice notes, not an assessment.");
    expect(dashboard).toContain("does not diagnose, score speech ability");
    expect(dashboard).toContain('href={`/exercises?category=${category.key}`}');
  });

  it("adds interactive, accessible time-range charts using real completion timestamps and local practice activity", () => {
    expect(dashboard).toContain("CHART_RANGE_OPTIONS = [7, 14, 30]");
    expect(dashboard).toContain("setChartRange(range)");
    expect(dashboard).toContain("aria-pressed={chartRange === range}");
    expect(dashboard).toContain("exerciseProgressQuery.data?.completions");
    expect(dashboard).toContain("dateKey(completion.completedAt) <= day");
    expect(dashboard).toContain('data-testid="local-practice-trend-chart"');
    expect(dashboard).toContain('data-testid="completion-timeline-chart"');
    expect(dashboard).toContain("not speech performance");
    expect(dashboard).toContain("Local practice stays on this device");
  });
});

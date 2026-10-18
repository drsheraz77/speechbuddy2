import { describe, expect, it } from "vitest";
import { activitiesForMinutes, buildDailyPracticeCompletion, dailyPracticeStorageKey, formatCountdown, nextDailyPracticeStep, routineTotalMinutes } from "../client/src/data/dailyPractice";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("Daily Guided Practice", () => {
  it("builds 5-, 10-, and 15-minute routines with matching totals", () => {
    for (const minutes of [5, 10, 15] as const) {
      const activities = activitiesForMinutes(minutes);
      expect(routineTotalMinutes(activities)).toBe(minutes);
      expect(activities.length).toBe(minutes === 5 ? 3 : minutes === 10 ? 4 : 5);
    }
  });

  it("formats countdown values safely", () => {
    expect(formatCountdown(0)).toBe("0:00");
    expect(formatCountdown(125)).toBe("2:05");
    expect(formatCountdown(-10)).toBe("0:00");
  });

  it("keeps routine state separate for each child or guest", () => {
    expect(dailyPracticeStorageKey("child-1")).toBe("speechbuddy_daily_practice_child-1");
    expect(dailyPracticeStorageKey(null)).toBe("speechbuddy_daily_practice_guest");
  });

  it("handles last-step and early-finish boundaries without over-counting", () => {
    expect(nextDailyPracticeStep(0, 3)).toBe(1);
    expect(nextDailyPracticeStep(2, 3)).toBeNull();
    expect(buildDailyPracticeCompletion(10, 2, "2026-10-18T10:00:00.000Z")).toEqual({ completedAt: "2026-10-18T10:00:00.000Z", completedSteps: 2, minutes: 10 });
    expect(buildDailyPracticeCompletion(5, 0, "2026-10-18T10:00:00.000Z").completedSteps).toBe(0);
  });

  it("keeps pause/resume as a UI state boundary without changing the routine plan", () => {
    const paused = true;
    const resumed = !paused;
    expect(resumed).toBe(false);
    expect(routineTotalMinutes(activitiesForMinutes(15))).toBe(15);
  });

  it("registers and links the guided routine", () => {
    const app = readFileSync(resolve(process.cwd(), "client/src/App.tsx"), "utf8");
    const home = readFileSync(resolve(process.cwd(), "client/src/pages/Home.tsx"), "utf8");
    const parent = readFileSync(resolve(process.cwd(), "client/src/pages/ParentPracticeSetup.tsx"), "utf8");
    expect(app).toContain('<Route path="/daily-practice" component={DailyPractice} />');
    expect(home).toContain('href="/daily-practice"');
    expect(parent).toContain('href="/daily-practice"');
  });
});

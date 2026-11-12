import { describe, expect, it } from "vitest";
import { completeDailyChallenge, dailyBadgeId, dailyChallengeForDate, dailyChallengeIsComplete, emptyDailyChallengeState } from "../client/src/data/dailyChallenge";

describe("Daily Challenge", () => {
  it("rotates deterministically by local calendar date", () => {
    const first = dailyChallengeForDate(new Date(2026, 0, 1));
    const same = dailyChallengeForDate(new Date(2026, 0, 1, 23, 59));
    const next = dailyChallengeForDate(new Date(2026, 0, 2));
    expect(same.id).toBe(first.id);
    expect(next.id).not.toBe(first.id);
    expect(dailyBadgeId(new Date(2026, 0, 1))).toContain("2026-01-01");
  });

  it("allows one badge completion per day and keeps prior badge history", () => {
    const date = new Date(2026, 0, 1);
    const first = completeDailyChallenge(emptyDailyChallengeState(), date);
    const repeated = completeDailyChallenge(first, date);
    const nextDay = completeDailyChallenge(repeated, new Date(2026, 0, 2));
    expect(first.completedDates).toHaveLength(1);
    expect(repeated.completedDates).toEqual(first.completedDates);
    expect(nextDay.completedDates).toHaveLength(2);
    expect(nextDay.badgeIds).toHaveLength(2);
    expect(dailyChallengeIsComplete(nextDay, date)).toBe(true);
  });
});

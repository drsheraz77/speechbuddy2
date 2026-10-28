import { describe, expect, it, vi, beforeEach } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

// ── Mock db helpers ────────────────────────────────────────────────────────────
vi.mock("./db", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./db")>();
  return {
    ...actual,
    getAllChildProfiles: vi.fn().mockResolvedValue([
      {
        id: 1,
        userId: 10,
        childName: "Alice",
        totalStars: 50,
        spentStars: 10,
        currentStreak: 7,
        longestStreak: 14,
        exercisesCompleted: 20,
        avatarEmoji: "🌟",
        streakFreezeActive: false,
        lastActivityDate: "2026-07-01",
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]),
    getVoiceStats: vi.fn().mockResolvedValue({
      totalAttempts: 5,
      averageScore: 82,
      bestWord: "cat",
      bestScore: 95,
    }),
    getEarnedMilestones: vi.fn().mockResolvedValue([3, 7]),
    getWeeklyActivity: vi.fn().mockResolvedValue([
      { date: "2026-06-25", attempts: 0 },
      { date: "2026-06-26", attempts: 1 },
      { date: "2026-06-27", attempts: 2 },
      { date: "2026-06-28", attempts: 0 },
      { date: "2026-06-29", attempts: 3 },
      { date: "2026-06-30", attempts: 1 },
      { date: "2026-07-01", attempts: 2 },
    ]),
  };
});

function makeCtx(userId = 1): TrpcContext {
  return {
    user: {
      id: userId,
      openId: "test-open-id",
      name: "Test Parent",
      email: "parent@test.com",
      loginMethod: "manus",
      role: "admin",
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    },
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
  };
}

describe("parent.getAllProfiles", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns enriched profiles with voice stats, milestones, and weekly activity", async () => {
    const caller = appRouter.createCaller(makeCtx());
    const profiles = await caller.parent.getAllProfiles();
    const { getAllChildProfiles } = await import("./db");

    expect(getAllChildProfiles).toHaveBeenCalledWith(1);

    expect(profiles).toHaveLength(1);
    const p = profiles[0];

    // Core profile fields
    expect(p.childName).toBe("Alice");
    expect(p.currentStreak).toBe(7);
    expect(p.exercisesCompleted).toBe(20);

    // Computed available stars
    expect(p.availableStars).toBe(40); // 50 - 10

    // Voice stats
    expect(p.voiceStats.totalAttempts).toBe(5);
    expect(p.voiceStats.averageScore).toBe(82);
    expect(p.voiceStats.bestWord).toBe("cat");

    // Milestones
    expect(p.milestonesEarned).toBe(2);
    expect(p.milestones).toEqual([3, 7]);

    // Weekly activity
    expect(p.weeklyActivity).toHaveLength(7);
    const totalAttempts = p.weeklyActivity.reduce(
      (sum: number, d: { attempts: number }) => sum + d.attempts,
      0
    );
    expect(totalAttempts).toBe(9); // 0+1+2+0+3+1+2
  });

  it("returns empty array when no profiles exist", async () => {
    const { getAllChildProfiles } = await import("./db");
    vi.mocked(getAllChildProfiles).mockResolvedValueOnce([]);

    const caller = appRouter.createCaller(makeCtx());
    const profiles = await caller.parent.getAllProfiles();
    expect(profiles).toHaveLength(0);
  });
});

describe("parent.getWeeklyActivity", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns 7 days of activity data for the authenticated user", async () => {
    const caller = appRouter.createCaller(makeCtx());
    const activity = await caller.parent.getWeeklyActivity();
    const { getWeeklyActivity } = await import("./db");

    expect(activity).toHaveLength(7);
    expect(activity[0]).toHaveProperty("date");
    expect(activity[0]).toHaveProperty("attempts");
    expect(getWeeklyActivity).toHaveBeenCalledWith(1, 7);
  });

  it("never accepts a caller-selected user id for weekly activity", async () => {
    const caller = appRouter.createCaller(makeCtx(42));
    const { getWeeklyActivity } = await import("./db");

    await caller.parent.getWeeklyActivity();

    expect(getWeeklyActivity).toHaveBeenLastCalledWith(42, 7);
    expect(getWeeklyActivity).not.toHaveBeenLastCalledWith(10, 7);
  });
});

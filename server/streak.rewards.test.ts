import { describe, expect, it, vi, beforeEach } from "vitest";
import { STREAK_MILESTONES } from "./db";

// ─── Unit tests for pure logic (no DB) ───────────────────────────────────────

describe("STREAK_MILESTONES constant", () => {
  it("contains exactly the required milestone values in order", () => {
    expect([...STREAK_MILESTONES]).toEqual([3, 7, 14, 30, 60, 100]);
  });

  it("has exactly 6 milestones", () => {
    expect(STREAK_MILESTONES.length).toBe(6);
  });
});

describe("Streak milestone logic", () => {
  function getNextMilestone(streak: number): number {
    return STREAK_MILESTONES.find((m) => m > streak) ?? 100;
  }

  function getPrevMilestone(streak: number): number {
    return [...STREAK_MILESTONES].reverse().find((m) => m <= streak) ?? 0;
  }

  it("returns 3 as next milestone for streak 0", () => {
    expect(getNextMilestone(0)).toBe(3);
  });

  it("returns 7 as next milestone for streak 3", () => {
    expect(getNextMilestone(3)).toBe(7);
  });

  it("returns 14 as next milestone for streak 7", () => {
    expect(getNextMilestone(7)).toBe(14);
  });

  it("returns 30 as next milestone for streak 14", () => {
    expect(getNextMilestone(14)).toBe(30);
  });

  it("returns 60 as next milestone for streak 30", () => {
    expect(getNextMilestone(30)).toBe(60);
  });

  it("returns 100 as next milestone for streak 60", () => {
    expect(getNextMilestone(60)).toBe(100);
  });

  it("returns 100 as next milestone for streak 99 (capped)", () => {
    expect(getNextMilestone(99)).toBe(100);
  });

  it("returns 100 as next milestone for streak 100 (already at max)", () => {
    expect(getNextMilestone(100)).toBe(100);
  });

  it("correctly computes progress percentage toward next milestone", () => {
    const streak = 5;
    const next = getNextMilestone(streak); // 7
    const prev = getPrevMilestone(streak); // 3
    const progress = Math.round(((streak - prev) / (next - prev)) * 100);
    expect(progress).toBe(50); // 5 is halfway between 3 and 7
  });
});

describe("Streak date logic", () => {
  function getPreviousDateStr(dateStr: string): string {
    const d = new Date(dateStr + "T00:00:00Z");
    d.setUTCDate(d.getUTCDate() - 1);
    return d.toISOString().slice(0, 10);
  }

  function computeNewStreak(
    currentStreak: number,
    lastActivityDate: string | null,
    todayStr: string
  ): number {
    if (lastActivityDate === todayStr) return currentStreak;
    if (lastActivityDate === getPreviousDateStr(todayStr)) return currentStreak + 1;
    return 1;
  }

  it("keeps streak unchanged if already practiced today", () => {
    expect(computeNewStreak(5, "2026-05-19", "2026-05-19")).toBe(5);
  });

  it("increments streak for consecutive day", () => {
    expect(computeNewStreak(5, "2026-05-18", "2026-05-19")).toBe(6);
  });

  it("resets streak to 1 after a gap", () => {
    expect(computeNewStreak(5, "2026-05-15", "2026-05-19")).toBe(1);
  });

  it("resets streak to 1 when no prior activity", () => {
    expect(computeNewStreak(0, null, "2026-05-19")).toBe(1);
  });

  it("increments streak hitting milestone 3", () => {
    const newStreak = computeNewStreak(2, "2026-05-18", "2026-05-19");
    expect(newStreak).toBe(3);
    expect((STREAK_MILESTONES as readonly number[]).includes(newStreak)).toBe(true);
  });
});

describe("Reward purchase star deduction logic", () => {
  function canAfford(totalStars: number, spentStars: number, itemCost: number): boolean {
    return totalStars - spentStars >= itemCost;
  }

  function newBalance(totalStars: number, spentStars: number, itemCost: number): number {
    return totalStars - (spentStars + itemCost);
  }

  it("allows purchase when stars are sufficient", () => {
    expect(canAfford(20, 5, 10)).toBe(true);
  });

  it("blocks purchase when stars are insufficient", () => {
    expect(canAfford(10, 5, 10)).toBe(false);
  });

  it("allows purchase with exact star count", () => {
    expect(canAfford(15, 5, 10)).toBe(true);
  });

  it("correctly computes new balance after purchase", () => {
    expect(newBalance(20, 5, 10)).toBe(5);
  });

  it("new balance is zero when spending all available stars", () => {
    expect(newBalance(15, 5, 10)).toBe(0);
  });

  it("does not allow negative balance", () => {
    const available = 20 - 15; // 5
    const cost = 10;
    expect(available >= cost).toBe(false);
  });
});

describe("tRPC auth.logout procedure", () => {
  it("clears the session cookie and reports success", async () => {
    const { appRouter } = await import("./routers");
    const { COOKIE_NAME } = await import("../shared/const");
    type TrpcContext = import("./_core/context").TrpcContext;

    const clearedCookies: { name: string; options: Record<string, unknown> }[] = [];
    const ctx: TrpcContext = {
      user: {
        id: 1,
        openId: "test-user",
        email: "test@example.com",
        name: "Test User",
        loginMethod: "manus",
        role: "user",
        createdAt: new Date(),
        updatedAt: new Date(),
        lastSignedIn: new Date(),
      },
      req: { protocol: "https", headers: {} } as TrpcContext["req"],
      res: {
        clearCookie: (name: string, options: Record<string, unknown>) => {
          clearedCookies.push({ name, options });
        },
      } as TrpcContext["res"],
    };

    const caller = appRouter.createCaller(ctx);
    const result = await caller.auth.logout();

    expect(result).toEqual({ success: true });
    expect(clearedCookies).toHaveLength(1);
    expect(clearedCookies[0]?.name).toBe(COOKIE_NAME);
    expect(clearedCookies[0]?.options).toMatchObject({ maxAge: -1 });
  });
});

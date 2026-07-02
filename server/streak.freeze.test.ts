/**
 * Tests for the Streak Freeze feature.
 * Covers:
 *  1. rewards.purchase routing to purchaseStreakFreeze for streak_freeze items
 *  2. Streak-freeze consumption logic (pure unit tests — no DB)
 */
import { describe, expect, it, vi, beforeEach } from "vitest";
import { TRPCError } from "@trpc/server";
import type { TrpcContext } from "./_core/context";

// ── Top-level mocks (hoisted by Vitest) ───────────────────────────────────────

vi.mock("./_core/llm", () => ({
  invokeLLM: vi.fn().mockResolvedValue({
    choices: [{ message: { content: JSON.stringify({ score: 85, phonemes: [], encouragement: "Great!", tips: [], pronunciationSteps: [] }) } }],
  }),
}));

vi.mock("./_core/voiceTranscription", () => ({
  transcribeAudio: vi.fn().mockResolvedValue({ text: "cat", language: "en", duration: 0.8, segments: [], task: "transcribe" }),
}));

vi.mock("./storage", () => ({
  storagePut: vi.fn().mockResolvedValue({ key: "voice-attempts/1/test.webm", url: "/manus-storage/test.webm" }),
}));

vi.mock("./db", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./db")>();
  return {
    ...actual,
    getAllRewardItems: vi.fn().mockResolvedValue([
      {
        id: 11,
        name: "Streak Freeze",
        type: "streak_freeze",
        cost: 30,
        emoji: "🛡️",
        description: "Protect your streak for one missed day",
        themeColor: null,
        sortOrder: 10,
        isActive: true,
      },
    ]),
    getOrCreateProfile: vi.fn().mockResolvedValue({
      id: 1,
      userId: 1,
      childName: "Test Child",
      totalStars: 50,
      spentStars: 0,
      currentStreak: 5,
      longestStreak: 10,
      exercisesCompleted: 20,
      lastActivityDate: null,
      streakFreezeActive: false,
      avatarEmoji: "🌟",
      createdAt: new Date(),
      updatedAt: new Date(),
    }),
    purchaseStreakFreeze: vi.fn().mockResolvedValue({ newStarBalance: 20 }),
    purchaseRewardItem: vi.fn().mockResolvedValue(undefined),
    getFullProfile: vi.fn().mockResolvedValue({
      id: 1,
      userId: 1,
      childName: "Test Child",
      totalStars: 50,
      spentStars: 30,
      currentStreak: 5,
      longestStreak: 10,
      exercisesCompleted: 20,
      lastActivityDate: null,
      streakFreezeActive: true,
      avatarEmoji: "🌟",
      availableStars: 20,
      earnedMilestones: [],
      unlockedRewardIds: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    }),
    checkAndAwardMilestone: vi.fn().mockResolvedValue(null),
    getEarnedMilestones: vi.fn().mockResolvedValue([]),
    updateProfile: vi.fn().mockResolvedValue(undefined),
    saveVoiceAttempt: vi.fn().mockResolvedValue(undefined),
    getVoiceStats: vi.fn().mockResolvedValue({ totalAttempts: 0, averageScore: null, bestWord: null, bestScore: null }),
    getVoiceHistory: vi.fn().mockResolvedValue([]),
  };
});

// ── Helpers ────────────────────────────────────────────────────────────────────

function makeCtx(userId = 1): TrpcContext {
  return {
    user: {
      id: userId,
      openId: "test-open-id",
      name: "Test User",
      email: "test@example.com",
      loginMethod: "manus",
      role: "user",
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    },
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
  };
}

// ── Tests: rewards.purchase (streak_freeze path) ───────────────────────────────

describe("rewards.purchase – streak_freeze item", () => {
  beforeEach(() => vi.clearAllMocks());

  it("calls purchaseStreakFreeze (not purchaseRewardItem) for streak_freeze item", async () => {
    // Re-set default mocks for this test
    const { purchaseStreakFreeze, purchaseRewardItem } = await import("./db");
    vi.mocked(purchaseStreakFreeze).mockResolvedValueOnce({ newStarBalance: 20 });

    const { appRouter } = await import("./routers");
    const caller = appRouter.createCaller(makeCtx());

    await caller.rewards.purchase({ itemId: 11 });

    expect(vi.mocked(purchaseStreakFreeze)).toHaveBeenCalledWith(1, 11);
    expect(vi.mocked(purchaseRewardItem)).not.toHaveBeenCalled();
  });

  it("returns profile with streakFreezeActive = true after purchase", async () => {
    const { appRouter } = await import("./routers");
    const caller = appRouter.createCaller(makeCtx());

    const result = await caller.rewards.purchase({ itemId: 11 });

    expect(result.streakFreezeActive).toBe(true);
  });

  it("throws BAD_REQUEST when freeze is already active", async () => {
    const { purchaseStreakFreeze } = await import("./db");
    vi.mocked(purchaseStreakFreeze).mockRejectedValueOnce(new Error("Already owned"));

    const { appRouter } = await import("./routers");
    const caller = appRouter.createCaller(makeCtx());

    await expect(caller.rewards.purchase({ itemId: 11 })).rejects.toMatchObject({
      code: "BAD_REQUEST",
      message: "Already owned",
    });
  });

  it("throws BAD_REQUEST when stars are insufficient", async () => {
    const { purchaseStreakFreeze } = await import("./db");
    vi.mocked(purchaseStreakFreeze).mockRejectedValueOnce(new Error("Not enough stars"));

    const { appRouter } = await import("./routers");
    const caller = appRouter.createCaller(makeCtx());

    await expect(caller.rewards.purchase({ itemId: 11 })).rejects.toMatchObject({
      code: "BAD_REQUEST",
      message: "Not enough stars",
    });
  });
});

// ── Tests: streak freeze consumption (pure logic) ─────────────────────────────

describe("Streak freeze consumption logic", () => {
  function getPreviousDateStr(dateStr: string): string {
    const d = new Date(dateStr + "T00:00:00Z");
    d.setUTCDate(d.getUTCDate() - 1);
    return d.toISOString().slice(0, 10);
  }

  /**
   * Mirrors the exact logic in routers.ts profile.completeExercise and
   * voice.submitAttempt so we can unit-test it without a real DB.
   */
  function computeNewStreakWithFreeze(
    currentStreak: number,
    lastActivityDate: string | null,
    todayStr: string,
    streakFreezeActive: boolean
  ): { newStreak: number; consumedFreeze: boolean } {
    if (lastActivityDate === todayStr) {
      return { newStreak: currentStreak, consumedFreeze: false };
    }
    if (lastActivityDate === getPreviousDateStr(todayStr)) {
      return { newStreak: currentStreak + 1, consumedFreeze: false };
    }
    if (streakFreezeActive && lastActivityDate) {
      const dayBeforeYesterday = getPreviousDateStr(getPreviousDateStr(todayStr));
      if (lastActivityDate >= dayBeforeYesterday) {
        return { newStreak: currentStreak + 1, consumedFreeze: true };
      }
      return { newStreak: 1, consumedFreeze: false };
    }
    return { newStreak: 1, consumedFreeze: false };
  }

  const today = "2026-07-02";
  const yesterday = "2026-07-01";
  const twoDaysAgo = "2026-06-30";
  const threeDaysAgo = "2026-06-29";

  it("preserves streak and consumes freeze when exactly one day was missed", () => {
    const { newStreak, consumedFreeze } = computeNewStreakWithFreeze(5, twoDaysAgo, today, true);
    expect(newStreak).toBe(6);
    expect(consumedFreeze).toBe(true);
  });

  it("does NOT consume freeze for a consecutive day (no gap)", () => {
    const { newStreak, consumedFreeze } = computeNewStreakWithFreeze(5, yesterday, today, true);
    expect(newStreak).toBe(6);
    expect(consumedFreeze).toBe(false);
  });

  it("resets streak to 1 when gap is more than one day even with freeze active", () => {
    const { newStreak, consumedFreeze } = computeNewStreakWithFreeze(5, threeDaysAgo, today, true);
    expect(newStreak).toBe(1);
    expect(consumedFreeze).toBe(false);
  });

  it("resets streak to 1 on gap when freeze is NOT active", () => {
    const { newStreak, consumedFreeze } = computeNewStreakWithFreeze(5, twoDaysAgo, today, false);
    expect(newStreak).toBe(1);
    expect(consumedFreeze).toBe(false);
  });

  it("keeps streak unchanged when practicing again today", () => {
    const { newStreak, consumedFreeze } = computeNewStreakWithFreeze(5, today, today, true);
    expect(newStreak).toBe(5);
    expect(consumedFreeze).toBe(false);
  });

  it("resets streak to 1 when no prior activity even with freeze active", () => {
    const { newStreak, consumedFreeze } = computeNewStreakWithFreeze(0, null, today, true);
    expect(newStreak).toBe(1);
    expect(consumedFreeze).toBe(false);
  });
});

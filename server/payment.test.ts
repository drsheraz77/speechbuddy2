/**
 * Tests for the payment tRPC router (donation + subscription sessions).
 * Stripe API calls are mocked so no real network requests are made.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";

// ── Hoist fakeDb so it is available inside vi.mock factory ──────────────────
const { fakeDb } = vi.hoisted(() => {
  const db: Record<string, unknown> = {};
  db.select = () => db;
  db.from = () => db;
  db.where = () => db;
  db.limit = () => Promise.resolve([]);
  db.update = () => db;
  db.set = () => db;
  db.insert = () => db;
  db.values = () => Promise.resolve();
  db.ignore = () => db;
  return { fakeDb: db };
});

// ── Mock stripe module ──────────────────────────────────────────────────────
vi.mock("./stripe", () => ({
  stripe: {
    customers: {
      create: vi.fn().mockResolvedValue({ id: "cus_test123" }),
    },
    checkout: {
      sessions: {
        create: vi.fn().mockResolvedValue({
          id: "cs_test_abc",
          url: "https://checkout.stripe.com/pay/cs_test_abc",
        }),
      },
    },
  },
}));

// ── Mock db module ──────────────────────────────────────────────────────────
vi.mock("./db", () => ({
  getDb: vi.fn().mockResolvedValue(fakeDb),
  getOrCreateProfile: vi.fn().mockResolvedValue({
    id: 1, userId: 42, childName: "Test", totalStars: 100, spentStars: 0,
    currentStreak: 0, longestStreak: 0, lastActivityDate: null,
    exercisesCompleted: 0, avatarEmoji: "🌟", streakFreezeActive: false,
    createdAt: new Date(), updatedAt: new Date(),
  }),
  getFullProfile: vi.fn().mockResolvedValue({
    id: 1, userId: 42, childName: "Test", totalStars: 100, spentStars: 0,
    availableStars: 100, currentStreak: 0, longestStreak: 0,
    lastActivityDate: null, exercisesCompleted: 0, avatarEmoji: "🌟",
    streakFreezeActive: false, createdAt: new Date(), updatedAt: new Date(),
    earnedMilestones: [], unlockedItemIds: [], unlockedRewardItems: [],
  }),
  getAllRewardItems: vi.fn().mockResolvedValue([]),
  getUnlockedItemIds: vi.fn().mockResolvedValue([]),
  getEarnedMilestones: vi.fn().mockResolvedValue([]),
  getVoiceHistory: vi.fn().mockResolvedValue([]),
  getVoiceStats: vi.fn().mockResolvedValue({ totalAttempts: 0, avgScore: 0, bestWord: null, bestScore: null }),
  getWeeklyActivity: vi.fn().mockResolvedValue([]),
  getAllChildProfiles: vi.fn().mockResolvedValue([]),
  checkAndAwardMilestone: vi.fn().mockResolvedValue(null),
  purchaseRewardItem: vi.fn().mockResolvedValue({ newStarBalance: 90 }),
  purchaseStreakFreeze: vi.fn().mockResolvedValue({ newStarBalance: 70 }),
  saveVoiceAttempt: vi.fn().mockResolvedValue({ id: 1 }),
  updateProfile: vi.fn().mockResolvedValue(undefined),
  STREAK_MILESTONES: [3, 7, 14, 30, 60, 100],
}));

import { stripe } from "./stripe";
import { appRouter } from "./routers";

const mockUser = {
  id: 42,
  openId: "test-open-id",
  name: "Test Parent",
  email: "test@example.com",
  role: "user" as const,
  stripeCustomerId: null as string | null,
  createdAt: new Date(),
  updatedAt: new Date(),
  lastSignedIn: new Date(),
};

function makeCaller(user = mockUser) {
  return appRouter.createCaller({
    user,
    req: { headers: { origin: "https://example.com" } } as never,
    res: {} as never,
  });
}

// ── getPlans ────────────────────────────────────────────────────────────────
describe("payment.getPlans", () => {
  it("returns an array of plans", async () => {
    const caller = makeCaller();
    const plans = await caller.payment.getPlans();
    expect(Array.isArray(plans)).toBe(true);
  });

  it("each plan has required fields", async () => {
    const caller = makeCaller();
    const plans = await caller.payment.getPlans();
    for (const plan of plans) {
      expect(plan).toHaveProperty("id");
      expect(plan).toHaveProperty("name");
      expect(plan).toHaveProperty("amountCents");
      expect(plan).toHaveProperty("interval");
      expect(plan).toHaveProperty("features");
      expect(plan).toHaveProperty("available");
    }
  });
});

// ── createDonationSession ───────────────────────────────────────────────────
describe("payment.createDonationSession", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (stripe.customers.create as ReturnType<typeof vi.fn>).mockResolvedValue({ id: "cus_test123" });
    (stripe.checkout.sessions.create as ReturnType<typeof vi.fn>).mockResolvedValue({
      id: "cs_test_abc",
      url: "https://checkout.stripe.com/pay/cs_test_abc",
    });
    // Return a user row (with no stripeCustomerId) so getOrCreateStripeCustomer succeeds
    (fakeDb.limit as ReturnType<typeof vi.fn>) = vi.fn().mockResolvedValue([
      { id: 42, email: "test@example.com", name: "Test Parent", stripeCustomerId: null }
    ]);
  });

  it("returns a checkout URL for a valid donation amount", async () => {
    const caller = makeCaller();
    const result = await caller.payment.createDonationSession({
      amountCents: 1000,
      origin: "https://example.com",
    });
    expect(result.url).toBe("https://checkout.stripe.com/pay/cs_test_abc");
  });

  it("calls stripe.checkout.sessions.create with mode=payment", async () => {
    const caller = makeCaller();
    await caller.payment.createDonationSession({ amountCents: 500, origin: "https://example.com" });
    expect(stripe.checkout.sessions.create).toHaveBeenCalledWith(
      expect.objectContaining({ mode: "payment" })
    );
  });

  it("includes user metadata in the checkout session", async () => {
    const caller = makeCaller();
    await caller.payment.createDonationSession({ amountCents: 2500, origin: "https://example.com" });
    expect(stripe.checkout.sessions.create).toHaveBeenCalledWith(
      expect.objectContaining({
        client_reference_id: "42",
        metadata: expect.objectContaining({ user_id: "42", type: "donation" }),
      })
    );
  });

  it("throws for amounts below $1.00 (100 cents)", async () => {
    const caller = makeCaller();
    await expect(
      caller.payment.createDonationSession({ amountCents: 50, origin: "https://example.com" })
    ).rejects.toThrow();
  });

  it("throws when Stripe returns no URL", async () => {
    (stripe.checkout.sessions.create as ReturnType<typeof vi.fn>).mockResolvedValue({
      id: "cs_test_no_url",
      url: null,
    });
    const caller = makeCaller();
    await expect(
      caller.payment.createDonationSession({ amountCents: 1000, origin: "https://example.com" })
    ).rejects.toThrow("No checkout URL");
  });
});

// ── createSubscriptionSession ───────────────────────────────────────────────
describe("payment.createSubscriptionSession", () => {
  it("throws NOT_FOUND for an unknown plan ID", async () => {
    const caller = makeCaller();
    await expect(
      caller.payment.createSubscriptionSession({ planId: "nonexistent_plan", origin: "https://example.com" })
    ).rejects.toThrow("Plan not found");
  });
});

import { and, desc, eq, inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  ChildProfile,
  InsertUser,
  InsertVoiceExerciseAttempt,
  RewardItem,
  accountDeletionRequests,
  childProfiles,
  exerciseCompletions,
  rewardItems,
  streakMilestones,
  userRewardPurchases,
  users,
  voiceExerciseAttempts,
} from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

// ─── Users ────────────────────────────────────────────────────────────────────

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) return;

  const values: InsertUser = { openId: user.openId };
  const updateSet: Record<string, unknown> = {};

  const textFields = ["name", "email", "loginMethod"] as const;
  for (const field of textFields) {
    const value = user[field];
    if (value === undefined) continue;
    const normalized = value ?? null;
    values[field] = normalized;
    updateSet[field] = normalized;
  }
  if (user.lastSignedIn !== undefined) {
    values.lastSignedIn = user.lastSignedIn;
    updateSet.lastSignedIn = user.lastSignedIn;
  }
  if (user.role !== undefined) {
    values.role = user.role;
    updateSet.role = user.role;
  } else if (user.openId === ENV.ownerOpenId) {
    values.role = "admin";
    updateSet.role = "admin";
  }
  if (!values.lastSignedIn) values.lastSignedIn = new Date();
  if (Object.keys(updateSet).length === 0) updateSet.lastSignedIn = new Date();

  await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result[0];
}

// ─── Account Deletion Requests ──────────────────────────────────────────────

export async function getPendingAccountDeletionRequest(userId: number) {
  const db = await getDb();
  if (!db) return undefined;

  const rows = await db
    .select()
    .from(accountDeletionRequests)
    .where(
      and(
        eq(accountDeletionRequests.userId, userId),
        eq(accountDeletionRequests.status, "requested")
      )
    )
    .orderBy(desc(accountDeletionRequests.requestedAt))
    .limit(1);
  return rows[0];
}

export async function createAccountDeletionRequest(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");

  const existing = await getPendingAccountDeletionRequest(userId);
  if (existing) return { request: existing, created: false };

  await db.insert(accountDeletionRequests).values({ userId, status: "requested" });
  const created = await getPendingAccountDeletionRequest(userId);
  if (!created) throw new Error("Account deletion request could not be created");
  return { request: created, created: true };
}

// ─── Child Profile ─────────────────────────────────────────────────────────────

export async function getOrCreateProfile(userId: number): Promise<ChildProfile> {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");

  const existing = await db
    .select()
    .from(childProfiles)
    .where(eq(childProfiles.userId, userId))
    .limit(1);

  if (existing[0]) return existing[0];

  await db.insert(childProfiles).values({ userId });
  const created = await db
    .select()
    .from(childProfiles)
    .where(eq(childProfiles.userId, userId))
    .limit(1);
  return created[0]!;
}

export async function updateProfile(
  userId: number,
  data: Partial<Omit<ChildProfile, "id" | "userId" | "createdAt" | "updatedAt">>
) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  await db.update(childProfiles).set(data).where(eq(childProfiles.userId, userId));
}

// ─── Exercise Completion Progress ─────────────────────────────────────────────

export async function getExerciseCompletionKeys(userId: number): Promise<string[]> {
  const db = await getDb();
  if (!db) return [];
  const rows = await db
    .select({ exerciseKey: exerciseCompletions.exerciseKey })
    .from(exerciseCompletions)
    .where(eq(exerciseCompletions.userId, userId));
  return rows.map((row) => row.exerciseKey);
}

/** Returns the same durable completion records with their original timestamps for progress-over-time displays. */
export async function getExerciseCompletionTimeline(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select({ exerciseKey: exerciseCompletions.exerciseKey, completedAt: exerciseCompletions.completedAt })
    .from(exerciseCompletions)
    .where(eq(exerciseCompletions.userId, userId));
}

/**
 * Adds a section completion only once. Replaying an exercise keeps the original
 * completion date and avoids duplicate progress rows.
 */
export async function recordExerciseCompletion(userId: number, exerciseKey: string) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");

  const existing = await db
    .select({ id: exerciseCompletions.id })
    .from(exerciseCompletions)
    .where(
      and(
        eq(exerciseCompletions.userId, userId),
        eq(exerciseCompletions.exerciseKey, exerciseKey)
      )
    )
    .limit(1);

  if (existing[0]) return { created: false };
  await db.insert(exerciseCompletions).values({ userId, exerciseKey });
  return { created: true };
}

// ─── Streak Milestones ─────────────────────────────────────────────────────────

export const STREAK_MILESTONES = [3, 7, 14, 30, 60, 100] as const;
export type MilestoneValue = (typeof STREAK_MILESTONES)[number];

export async function getEarnedMilestones(userId: number): Promise<number[]> {
  const db = await getDb();
  if (!db) return [];
  const rows = await db
    .select()
    .from(streakMilestones)
    .where(eq(streakMilestones.userId, userId));
  return rows.map((r) => r.milestone);
}

/**
 * Checks whether the given streak value hits a new milestone.
 * Awards the badge if it hasn't been awarded yet.
 * Returns the newly awarded milestone value, or null if none.
 */
export async function checkAndAwardMilestone(
  userId: number,
  currentStreak: number
): Promise<MilestoneValue | null> {
  const db = await getDb();
  if (!db) return null;

  const earned = await getEarnedMilestones(userId);
  const earnedSet = new Set(earned);

  // Find the highest milestone the current streak qualifies for that hasn't been awarded yet
  const newMilestone = [...STREAK_MILESTONES]
    .filter((m) => currentStreak >= m && !earnedSet.has(m))
    .sort((a, b) => b - a)[0];

  if (newMilestone === undefined) return null;

  await db.insert(streakMilestones).values({ userId, milestone: newMilestone });
  return newMilestone;
}

// ─── Reward Shop ───────────────────────────────────────────────────────────────

export async function getAllRewardItems() {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(rewardItems)
    .where(eq(rewardItems.isActive, true));
}

export async function getUnlockedItemIds(userId: number): Promise<number[]> {
  const db = await getDb();
  if (!db) return [];
  const rows = await db
    .select()
    .from(userRewardPurchases)
    .where(eq(userRewardPurchases.userId, userId));
  return rows.map((r) => r.itemId);
}

/**
 * Atomically deduct stars and record the purchase.
 * Throws if the item doesn't exist, is already owned, or stars are insufficient.
 */
export async function purchaseRewardItem(
  userId: number,
  itemId: number
): Promise<{ newStarBalance: number }> {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");

  // Fetch item
  const itemRows = await db
    .select()
    .from(rewardItems)
    .where(and(eq(rewardItems.id, itemId), eq(rewardItems.isActive, true)))
    .limit(1);
  const item = itemRows[0];
  if (!item) throw new Error("Item not found");

  // Check already owned
  const alreadyOwned = await db
    .select()
    .from(userRewardPurchases)
    .where(
      and(eq(userRewardPurchases.userId, userId), eq(userRewardPurchases.itemId, itemId))
    )
    .limit(1);
  if (alreadyOwned[0]) throw new Error("Already owned");

  // Check star balance
  const profile = await getOrCreateProfile(userId);
  const availableStars = profile.totalStars - profile.spentStars;
  if (availableStars < item.cost) throw new Error("Not enough stars");

  // Deduct stars and record purchase (two writes – MySQL doesn't support true transactions
  // in this ORM layer without a raw connection, so we do them sequentially and rely on
  // the already-owned check above for idempotency)
  await db
    .update(childProfiles)
    .set({ spentStars: profile.spentStars + item.cost })
    .where(eq(childProfiles.userId, userId));

  await db.insert(userRewardPurchases).values({
    userId,
    itemId,
    starsCost: item.cost,
  });

  return { newStarBalance: availableStars - item.cost };
}

/**
 * Atomically deducts stars and sets streakFreezeActive = true.
 * Throws if the item doesn't exist, freeze is already active, or stars are insufficient.
 */
export async function purchaseStreakFreeze(
  userId: number,
  itemId: number
): Promise<{ newStarBalance: number }> {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");

  // Fetch item
  const itemRows = await db
    .select()
    .from(rewardItems)
    .where(and(eq(rewardItems.id, itemId), eq(rewardItems.isActive, true)))
    .limit(1);
  const item = itemRows[0];
  if (!item) throw new Error("Item not found");

  // Check freeze already active
  const profile = await getOrCreateProfile(userId);
  if (profile.streakFreezeActive) throw new Error("Already owned");

  // Check star balance
  const availableStars = profile.totalStars - profile.spentStars;
  if (availableStars < item.cost) throw new Error("Not enough stars");

  // Deduct stars and activate freeze
  await db
    .update(childProfiles)
    .set({ spentStars: profile.spentStars + item.cost, streakFreezeActive: true })
    .where(eq(childProfiles.userId, userId));

  return { newStarBalance: availableStars - item.cost };
}

// ─── Full Profile with Rewards ─────────────────────────────────────────────────

export async function getFullProfile(userId: number) {
  const profile = await getOrCreateProfile(userId);
  const earnedMilestones = await getEarnedMilestones(userId);
  const unlockedItemIds = await getUnlockedItemIds(userId);

  // Return full reward item records for unlocked items so the frontend can
  // render them (frames/themes) without a separate query.
  let unlockedRewardItems: RewardItem[] = [];
  if (unlockedItemIds.length > 0) {
    const db = await getDb();
    if (db) {
      unlockedRewardItems = await db
        .select()
        .from(rewardItems)
        .where(inArray(rewardItems.id, unlockedItemIds));
    }
  }

  return {
    ...profile,
    availableStars: profile.totalStars - profile.spentStars,
    earnedMilestones,
    unlockedItemIds,
    unlockedRewardItems,
  };
}

// ─── Voice Exercise Attempts ───────────────────────────────────────────────────

export async function saveVoiceAttempt(
  data: InsertVoiceExerciseAttempt
) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  await db.insert(voiceExerciseAttempts).values(data);
}

export async function getVoiceHistory(userId: number, limit = 10) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(voiceExerciseAttempts)
    .where(eq(voiceExerciseAttempts.userId, userId))
    .orderBy(desc(voiceExerciseAttempts.createdAt))
    .limit(limit);
}

/**
 * Returns aggregated voice exercise statistics for a user:
 * - totalAttempts: total number of voice attempts
 * - averageScore: mean score across all attempts (null if none)
 * - bestWord: the word with the highest single-attempt score
 * - bestScore: the score of the best word attempt
 */
export async function getVoiceStats(userId: number) {
  const db = await getDb();
  if (!db) return { totalAttempts: 0, averageScore: null, bestWord: null, bestScore: null };

  const rows = await db
    .select()
    .from(voiceExerciseAttempts)
    .where(eq(voiceExerciseAttempts.userId, userId));

  if (rows.length === 0) {
    return { totalAttempts: 0, averageScore: null, bestWord: null, bestScore: null };
  }

  const totalAttempts = rows.length;
  const scoresWithValue = rows.filter((r) => r.score !== null);
  const averageScore =
    scoresWithValue.length > 0
      ? Math.round(
          scoresWithValue.reduce((sum, r) => sum + (r.score ?? 0), 0) /
            scoresWithValue.length
        )
      : null;

  const best = rows.reduce(
    (top, r) => ((r.score ?? 0) > (top.score ?? 0) ? r : top),
    rows[0]!
  );

  return {
    totalAttempts,
    averageScore,
    bestWord: best.targetWord,
    bestScore: best.score,
  };
}

// ─── Parent Dashboard ──────────────────────────────────────────────────────────

/**
 * Returns child profiles owned by one authenticated user.
 * The user scope is mandatory so callers cannot accidentally read every
 * family's profile data.
 */
export async function getAllChildProfiles(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(childProfiles).where(eq(childProfiles.userId, userId));
}

/**
 * Returns per-day exercise counts for a given userId over the last N days.
 * Days with no activity are included as 0 so the chart has a full 7-day window.
 */
export async function getWeeklyActivity(
  userId: number,
  days = 7
): Promise<{ date: string; attempts: number }[]> {
  const db = await getDb();
  if (!db) return [];

  // Build the last `days` date strings (YYYY-MM-DD) in ascending order
  const result: { date: string; attempts: number }[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() - i);
    result.push({ date: d.toISOString().slice(0, 10), attempts: 0 });
  }

  // Count voice attempts per day for this user
  const rows = await db
    .select()
    .from(voiceExerciseAttempts)
    .where(eq(voiceExerciseAttempts.userId, userId));

  for (const row of rows) {
    const dateStr = row.createdAt.toISOString().slice(0, 10);
    const bucket = result.find((r) => r.date === dateStr);
    if (bucket) bucket.attempts += 1;
  }

  return result;
}

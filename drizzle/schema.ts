import {
  boolean,
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Child profile – one per authenticated user (the parent creates one profile).
 * Stores the child's name, star balance, current streak, and cumulative stats.
 */
export const childProfiles = mysqlTable("child_profiles", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  childName: varchar("childName", { length: 128 }).notNull().default("My Child"),
  totalStars: int("totalStars").notNull().default(0),
  spentStars: int("spentStars").notNull().default(0),
  currentStreak: int("currentStreak").notNull().default(0),
  longestStreak: int("longestStreak").notNull().default(0),
  lastActivityDate: varchar("lastActivityDate", { length: 10 }), // YYYY-MM-DD
  exercisesCompleted: int("exercisesCompleted").notNull().default(0),
  avatarEmoji: varchar("avatarEmoji", { length: 8 }).default("🌟"),
  streakFreezeActive: boolean("streakFreezeActive").notNull().default(false),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type ChildProfile = typeof childProfiles.$inferSelect;
export type InsertChildProfile = typeof childProfiles.$inferInsert;

/**
 * Streak milestone badges – one row per milestone reached per user.
 * Milestone values are restricted to: 3, 7, 14, 30, 60, 100.
 */
export const streakMilestones = mysqlTable("streak_milestones", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  milestone: int("milestone").notNull(), // 3 | 7 | 14 | 30 | 60 | 100
  awardedAt: timestamp("awardedAt").defaultNow().notNull(),
});

export type StreakMilestone = typeof streakMilestones.$inferSelect;

/**
 * Reward shop catalogue – static items seeded once.
 * type: "frame" = avatar frame overlay, "theme" = background colour theme.
 */
export const rewardItems = mysqlTable("reward_items", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 64 }).notNull(),
  description: text("description"),
  type: mysqlEnum("type", ["frame", "theme", "streak_freeze"]).notNull(),
  cost: int("cost").notNull(), // star cost
  emoji: varchar("emoji", { length: 16 }),
  themeColor: varchar("themeColor", { length: 32 }), // CSS colour value for themes
  sortOrder: int("sortOrder").notNull().default(0),
  isActive: boolean("isActive").notNull().default(true),
});

export type RewardItem = typeof rewardItems.$inferSelect;

/**
 * User reward purchases – one row per item purchased per user (atomic).
 */
export const userRewardPurchases = mysqlTable("user_reward_purchases", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  itemId: int("itemId").notNull(),
  starsCost: int("starsCost").notNull(),
  purchasedAt: timestamp("purchasedAt").defaultNow().notNull(),
});

export type UserRewardPurchase = typeof userRewardPurchases.$inferSelect;

/**
 * Voice exercise attempts – stores each child's voice recording attempt,
 * the Whisper transcription, LLM phoneme feedback, and score.
 */
export const voiceExerciseAttempts = mysqlTable("voice_exercise_attempts", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  targetWord: varchar("targetWord", { length: 128 }).notNull(),
  targetPhonemes: varchar("targetPhonemes", { length: 256 }), // e.g. "r-æ-b-ɪ-t"
  transcription: text("transcription"),         // Whisper output
  score: int("score"),                           // 0-100
  feedbackJson: text("feedbackJson"),            // JSON: { phonemes, encouragement, tips }
  audioKey: varchar("audioKey", { length: 512 }), // S3 key
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type VoiceExerciseAttempt = typeof voiceExerciseAttempts.$inferSelect;
export type InsertVoiceExerciseAttempt = typeof voiceExerciseAttempts.$inferInsert;

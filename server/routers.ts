import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { generateImage } from "./_core/imageGeneration";
import { notifyOwner } from "./_core/notification";
import { systemRouter } from "./_core/systemRouter";
import { paymentRouter } from "./paymentRouter";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { transcribeAudioBuffer } from "./_core/voiceTranscription";
import { storagePut } from "./storage";
import {
  STREAK_MILESTONES,
  checkAndAwardMilestone,
  createAccountDeletionRequest,
  getAllChildProfiles,
  getAllRewardItems,
  getEarnedMilestones,
  getExerciseCompletionKeys,
  getExerciseCompletionTimeline,
  getFullProfile,
  getPendingAccountDeletionRequest,
  getOrCreateProfile,
  getVoiceHistory,
  getVoiceStats,
  getWeeklyActivity,
  purchaseRewardItem,
  purchaseStreakFreeze,
  recordExerciseCompletion,
  updateProfile,
} from "./db";

export const appRouter = router({
  system: systemRouter,
  payment: paymentRouter,

  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),

  // ─── Profile ───────────────────────────────────────────────────────────────
  profile: router({
    /**
     * Returns the child's profile including available stars, earned milestone
     * badges, and unlocked reward item IDs.
     */
    get: protectedProcedure.query(async ({ ctx }) => {
      return getFullProfile(ctx.user.id);
    }),

    update: protectedProcedure
      .input(z.object({ childName: z.string().min(1).max(128).optional() }))
      .mutation(async ({ ctx, input }) => {
        await updateProfile(ctx.user.id, { childName: input.childName });
        return getFullProfile(ctx.user.id);
      }),

    accountDeletionStatus: protectedProcedure.query(async ({ ctx }) => {
      return getPendingAccountDeletionRequest(ctx.user.id);
    }),

    requestAccountDeletion: protectedProcedure
      .input(z.object({ confirmation: z.literal("DELETE") }))
      .mutation(async ({ ctx }) => {
        const result = await createAccountDeletionRequest(ctx.user.id);

        if (result.created) {
          const contact = ctx.user.email ?? "No email on account";
          void notifyOwner({
            title: "SpeechBuddy account deletion request",
            content: `User ${ctx.user.id} (${ctx.user.name ?? "Unnamed parent"}; ${contact}) requested deletion of their SpeechBuddy account and associated child practice records. Review and process the request in accordance with the privacy policy.`,
          }).catch((error) => console.warn("[Privacy] Failed to notify owner of deletion request:", error));
        }

        return {
          created: result.created,
          status: result.request.status,
          requestedAt: result.request.requestedAt,
        };
      }),

    /**
     * Simulates completing an exercise: awards stars, updates streak,
     * checks for milestone, and returns the new profile state plus any
     * newly awarded milestone so the frontend can trigger a celebration.
     */
    completeExercise: protectedProcedure
      .input(
        z.object({
          starsEarned: z.number().int().min(0).max(3),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const profile = await getOrCreateProfile(ctx.user.id);

        const todayStr = new Date().toISOString().slice(0, 10); // YYYY-MM-DD
        const lastDate = profile.lastActivityDate;

        let newStreak = profile.currentStreak;
        let consumedFreeze = false;
        if (lastDate === todayStr) {
          // Already practiced today – streak unchanged
        } else if (lastDate === getPreviousDateStr(todayStr)) {
          // Consecutive day
          newStreak += 1;
        } else if (profile.streakFreezeActive && lastDate) {
          // Gap of exactly one day AND freeze is active – preserve streak
          const dayBeforeYesterday = getPreviousDateStr(getPreviousDateStr(todayStr));
          if (lastDate >= dayBeforeYesterday) {
            // Missed exactly one day – freeze absorbs it
            consumedFreeze = true;
            newStreak += 1; // still counts as consecutive after freeze
          } else {
            // Gap is more than one day – freeze can't help
            newStreak = 1;
          }
        } else {
          // Gap – reset streak
          newStreak = 1;
        }

        const newTotal = profile.totalStars + input.starsEarned;
        const newExercises = profile.exercisesCompleted + 1;
        const newLongest = Math.max(profile.longestStreak, newStreak);

        await updateProfile(ctx.user.id, {
          totalStars: newTotal,
          currentStreak: newStreak,
          longestStreak: newLongest,
          lastActivityDate: todayStr,
          exercisesCompleted: newExercises,
          ...(consumedFreeze ? { streakFreezeActive: false } : {}),
        });

        // Check if a new streak milestone was just hit
        const newMilestone = await checkAndAwardMilestone(ctx.user.id, newStreak);

        const updatedProfile = await getFullProfile(ctx.user.id);
        return { profile: updatedProfile, newMilestone };
      }),
  }),

  // ─── Exercise Completion Progress ───────────────────────────────────────────
  exerciseProgress: router({
    get: protectedProcedure.query(async ({ ctx }) => {
      const [completedKeys, completions] = await Promise.all([
        getExerciseCompletionKeys(ctx.user.id),
        getExerciseCompletionTimeline(ctx.user.id),
      ]);
      return { completedKeys, completions };
    }),

    complete: protectedProcedure
      .input(
        z.object({
          exerciseKey: z.enum(["rhyming", "sentences", "twisters", "pictures"]),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const result = await recordExerciseCompletion(ctx.user.id, input.exerciseKey);
        const [completedKeys, completions] = await Promise.all([
          getExerciseCompletionKeys(ctx.user.id),
          getExerciseCompletionTimeline(ctx.user.id),
        ]);
        return { ...result, completedKeys, completions };
      }),
  }),

  // ─── Streak ────────────────────────────────────────────────────────────────
  streak: router({
    /**
     * Returns all milestone values earned by the current user.
     */
    getMilestones: protectedProcedure.query(async ({ ctx }) => {
      const earned = await getEarnedMilestones(ctx.user.id);
      return {
        earned,
        all: [...STREAK_MILESTONES],
      };
    }),

    /**
     * Manually trigger a milestone check (e.g. after an external streak update).
     * Returns the newly awarded milestone or null.
     */
    checkMilestone: protectedProcedure.mutation(async ({ ctx }) => {
      const profile = await getOrCreateProfile(ctx.user.id);
      const newMilestone = await checkAndAwardMilestone(
        ctx.user.id,
        profile.currentStreak
      );
      return { newMilestone };
    }),
  }),

  // ─── Parent-authorized practice comparison ─────────────────────────────────────────
  voice: router({
    comparePronunciation: publicProcedure
      .input(z.object({
        targetWord: z.string().min(1).max(80),
        audioBase64: z.string().min(1).max(7_000_000),
        mimeType: z.string().max(100).default("audio/webm"),
        parentConsent: z.literal(true),
      }))
      .mutation(async ({ input }) => {
        const audioBuffer = Buffer.from(input.audioBase64, "base64");
        if (audioBuffer.length > 5 * 1024 * 1024) throw new TRPCError({ code: "PAYLOAD_TOO_LARGE", message: "Please use a shorter recording for the one-time comparison." });
        const response = await transcribeAudioBuffer({
          audioBuffer,
          mimeType: input.mimeType,
          language: "en",
          prompt: `The speaker is practising the single English word: ${input.targetWord}. Transcribe only what was said.`,
        });
        if ("error" in response) throw new TRPCError({ code: "BAD_REQUEST", message: "The one-time comparison could not be completed. You can still use local playback and a parent mark." });
        const transcription = response.text.trim();
        const similarityPercent = transcriptionSimilarity(input.targetWord, transcription);
        const wordMatchStatus = similarityPercent === 100
          ? "expected_word_transcribed"
          : transcription
            ? "different_or_unclear_word_transcribed"
            : "no_clear_word_transcribed";
        return {
          transcription,
          similarityPercent,
          wordMatchStatus,
          syllableCues: transcriptionSyllableCues(input.targetWord, transcription),
          label: "AI-assisted word-match cue",
          reviewMessage: wordMatchStatus === "expected_word_transcribed"
            ? "The AI transcription matched the expected word. This is not confirmation that the target sound was accurate or undistorted."
            : "The AI transcription did not clearly match the expected word. This does not identify which sound was different or establish that the child produced it incorrectly.",
          limitation: "This one-time AI transcription cue is not an articulation-accuracy judgment, a clinical assessment, diagnosis, or pass/fail score. A qualified speech-language professional should listen and guide practice when a parent is uncertain. Audio and transcript are not saved by SpeechBuddy after this response.",
        };
      }),

    /**
     * Returns aggregated voice stats: totalAttempts, averageScore, bestWord, bestScore.
     */
    stats: protectedProcedure.query(async ({ ctx }) => {
      return getVoiceStats(ctx.user.id);
    }),

    /**
     * Returns the last 10 voice exercise attempts for the current user.
     */
    getHistory: protectedProcedure.query(async ({ ctx }) => {
      const rows = await getVoiceHistory(ctx.user.id, 10);
      return rows.map((r) => ({
        ...r,
        feedback: r.feedbackJson ? JSON.parse(r.feedbackJson) : null,
      }));
    }),
  }),

  // ─── Share ─────────────────────────────────────────────────────────────────
  share: router({
    /**
     * Generates a personalised achievement card image for sharing on Instagram.
     * Uses AI image generation to create a child-friendly card showing the
     * child's name, streak, stars, exercises, and earned milestone badges.
     * Returns a public URL to the generated image stored in S3.
     */
    generateCard: protectedProcedure.mutation(async ({ ctx }) => {
      const profile = await getFullProfile(ctx.user.id);

      const childName = profile.childName ?? "Speech Star";
      const streak = profile.currentStreak;
      const longestStreak = profile.longestStreak;
      const totalStars = profile.totalStars;
      const exercises = profile.exercisesCompleted;
      const milestones = profile.earnedMilestones;

      // Build milestone badge text
      const milestoneEmojis: Record<number, string> = {
        3: "🌱", 7: "⭐", 14: "🌟", 30: "🏅", 60: "🥇", 100: "🏆",
      };
      const badgeText = milestones.length > 0
        ? milestones.map((m) => `${milestoneEmojis[m] ?? "🎖️"} ${m}-day`).join("  ")
        : "Keep going to earn badges!";

      const prompt = `Create a vibrant, child-friendly Instagram achievement card (square 1:1 ratio) for a speech therapy app called SpeechBuddy.

Subject: A celebratory achievement card for a child named "${childName}" showing their speech practice stats.

Composition: Square card with rounded corners. Bright purple-to-pink gradient background (#7C3AED to #EC4899). A cheerful cartoon owl mascot (small, top-right corner). Colourful confetti and sparkles scattered lightly in the background. All stats displayed in clear, bold, rounded white text on semi-transparent white pill/badge shapes.

Style: Bright, playful, child-friendly illustration. Celebratory and joyful mood. Soft glowing effects. Rounded bubbly typography throughout.

Text/content to render (render ALL of this exactly):
- Top centre: Large bold white text: "${childName}'s Achievement!"
- Below name: Subtitle in smaller white text: "SpeechBuddy Progress Card"
- Stat row 1: "🔥 ${streak}-Day Streak"
- Stat row 2: "⭐ ${totalStars} Stars Earned"
- Stat row 3: "📚 ${exercises} Exercises Done"
- Stat row 4: "🏆 Best Streak: ${longestStreak} days"
- Milestone badges section label: "Badges Earned:"
- Milestone badges: "${badgeText}"
- Bottom: Small text "speechbuddy.org"

Constraints: Square 1:1 aspect ratio. All text clearly legible on gradient background. Rounded bubbly font. No adult imagery. No dark themes.

Avoid: Cluttered layout, illegible text, dark colours, realistic photography.`;

      try {
        const { url } = await generateImage({ prompt });
        if (!url) throw new Error("Image generation returned no URL");
        return { url };
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Image generation failed";
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: msg });
      }
    }),
  }),

  // ─── Parent Dashboard ──────────────────────────────────────────────────────
  parent: router({
    /**
     * Returns all child profiles with aggregated voice stats, milestones,
     * available stars, and 7-day weekly activity for the parent overview.
     */
    getAllProfiles: protectedProcedure.query(async () => {
      const profiles = await getAllChildProfiles();
      const enriched = await Promise.all(
        profiles.map(async (p) => {
          const [voiceStats, milestones, weeklyActivity] = await Promise.all([
            getVoiceStats(p.userId),
            getEarnedMilestones(p.userId),
            getWeeklyActivity(p.userId, 7),
          ]);
          return {
            ...p,
            availableStars: p.totalStars - p.spentStars,
            voiceStats,
            milestonesEarned: milestones.length,
            milestones,
            weeklyActivity,
          };
        })
      );
      return enriched;
    }),

    /**
     * Returns 7-day per-day voice attempt counts for a specific userId.
     */
    getWeeklyActivity: protectedProcedure
      .input(z.object({ userId: z.number().int() }))
      .query(async ({ input }) => {
        return getWeeklyActivity(input.userId, 7);
      }),
  }),


  // ─── Rewards ───────────────────────────────────────────────────────────────
  rewards: router({
    /**
     * Returns all active reward shop items with an `isUnlocked` flag for the
     * current user.
     */
    list: publicProcedure.query(async ({ ctx }) => {
      const items = await getAllRewardItems();
      // For authenticated users, enrich with unlock/afford state
      if (ctx.user) {
        const profile = await getFullProfile(ctx.user.id);
        const unlockedSet = new Set(profile.unlockedItemIds);
        return items.map((item) => ({
          ...item,
          isUnlocked: unlockedSet.has(item.id),
          canAfford: profile.availableStars >= item.cost,
        }));
      }
      // Guest: all items locked, none affordable
      return items.map((item) => ({
        ...item,
        isUnlocked: false,
        canAfford: false,
      }));
    }),

    /**
     * Atomically deducts stars and records the purchase.
     * For streak_freeze items, sets streakFreezeActive = true on the profile
     * instead of inserting a purchase row.
     * Returns the updated profile (with new star balance and unlocked IDs).
     */
    purchase: protectedProcedure
      .input(z.object({ itemId: z.number().int().positive() }))
      .mutation(async ({ ctx, input }) => {
        // Determine item type to route to correct purchase handler
        const itemRows = await getAllRewardItems();
        const item = itemRows.find((i) => i.id === input.itemId);

        try {
          if (item?.type === "streak_freeze") {
            await purchaseStreakFreeze(ctx.user.id, input.itemId);
          } else {
            await purchaseRewardItem(ctx.user.id, input.itemId);
          }
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : "Purchase failed";
          if (msg === "Not enough stars") {
            throw new TRPCError({ code: "BAD_REQUEST", message: "Not enough stars" });
          }
          if (msg === "Already owned") {
            throw new TRPCError({ code: "BAD_REQUEST", message: "Already owned" });
          }
          if (msg === "Item not found") {
            throw new TRPCError({ code: "NOT_FOUND", message: "Item not found" });
          }
          throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: msg });
        }
        return getFullProfile(ctx.user.id);
      }),
  }),
});

export type AppRouter = typeof appRouter;

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getPreviousDateStr(dateStr: string): string {
  const d = new Date(dateStr + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

function transcriptionSimilarity(target: string, transcript: string) {
  const clean = (value: string) => value.toLowerCase().replace(/[^a-z]/g, "");
  const expected = clean(target);
  const heard = clean(transcript);
  if (!expected || !heard) return 0;
  if (heard.includes(expected) || expected.includes(heard)) return 100;
  const row = Array.from({ length: expected.length + 1 }, (_, index) => index);
  for (let column = 1; column <= heard.length; column++) {
    let previous = row[0];
    row[0] = column;
    for (let position = 1; position <= expected.length; position++) {
      const current = row[position];
      row[position] = Math.min(row[position] + 1, row[position - 1] + 1, previous + (expected[position - 1] === heard[column - 1] ? 0 : 1));
      previous = current;
    }
  }
  return Math.max(0, Math.round((1 - row[expected.length] / Math.max(expected.length, heard.length)) * 100));
}

function transcriptionSyllableCues(target: string, transcript: string) {
  const clean = (value: string) => value.toLowerCase().replace(/[^a-z]/g, "");
  const expected = clean(target);
  const heard = clean(transcript);
  const syllables = expected.match(/[^aeiouy]*[aeiouy]+(?:[^aeiouy](?![aeiouy]))?/g) ?? [expected];
  const exact = expected === heard;
  return syllables.filter(Boolean).map((syllable, index) => ({
    syllable,
    status: exact || heard.includes(syllable) ? "heard" : "review",
    prompt: exact || heard.includes(syllable) ? `Keep practising “${syllable}” slowly.` : `Try “${syllable}” slowly with a parent listening.`,
    order: index + 1,
  }));
}

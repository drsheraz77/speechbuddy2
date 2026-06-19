import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { generateImage } from "./_core/imageGeneration";
import { systemRouter } from "./_core/systemRouter";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import {
  STREAK_MILESTONES,
  checkAndAwardMilestone,
  getAllRewardItems,
  getEarnedMilestones,
  getFullProfile,
  getOrCreateProfile,
  purchaseRewardItem,
  updateProfile,
} from "./db";

export const appRouter = router({
  system: systemRouter,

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
        if (lastDate === todayStr) {
          // Already practiced today – streak unchanged
        } else if (lastDate === getPreviousDateStr(todayStr)) {
          // Consecutive day
          newStreak += 1;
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
        });

        // Check if a new streak milestone was just hit
        const newMilestone = await checkAndAwardMilestone(ctx.user.id, newStreak);

        const updatedProfile = await getFullProfile(ctx.user.id);
        return { profile: updatedProfile, newMilestone };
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

  // ─── Rewards ───────────────────────────────────────────────────────────────
  rewards: router({
    /**
     * Returns all active reward shop items with an `isUnlocked` flag for the
     * current user.
     */
    list: protectedProcedure.query(async ({ ctx }) => {
      const [items, profile] = await Promise.all([
        getAllRewardItems(),
        getFullProfile(ctx.user.id),
      ]);
      const unlockedSet = new Set(profile.unlockedItemIds);
      return items.map((item) => ({
        ...item,
        isUnlocked: unlockedSet.has(item.id),
        canAfford: profile.availableStars >= item.cost,
      }));
    }),

    /**
     * Atomically deducts stars and records the purchase.
     * Returns the updated profile (with new star balance and unlocked IDs).
     */
    purchase: protectedProcedure
      .input(z.object({ itemId: z.number().int().positive() }))
      .mutation(async ({ ctx, input }) => {
        try {
          await purchaseRewardItem(ctx.user.id, input.itemId);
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

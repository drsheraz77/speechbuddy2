import { TRPCError } from "@trpc/server";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { generateImage } from "./_core/imageGeneration";
import { notifyOwner } from "./_core/notification";
import { systemRouter } from "./_core/systemRouter";
import { paymentRouter } from "./paymentRouter";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { transcribeAudioBuffer } from "./_core/voiceTranscription";

const AI_COMPARISON_WINDOW_MS = 60_000;
const AI_COMPARISON_LIMIT = 5;
const AI_CONSENT_TTL_MS = 10 * 60_000;
const aiComparisonRate = new Map<string, { startedAt: number; count: number }>();
const aiConsentTokens = new Map<string, { targetWord: string; expiresAt: number; used: boolean }>();
const contactRate = new Map<string, { startedAt: number; count: number }>();

function requesterKey(req: { headers: Record<string, string | string[] | undefined> }) {
  const forwarded = req.headers["x-forwarded-for"];
  const address = Array.isArray(forwarded) ? forwarded[0] : forwarded;
  return address?.split(",")[0]?.trim() || "unknown-requester";
}

function enforceAiRateLimit(key: string) {
  const now = Date.now();
  const current = aiComparisonRate.get(key);
  if (!current || now - current.startedAt >= AI_COMPARISON_WINDOW_MS) {
    aiComparisonRate.set(key, { startedAt: now, count: 1 });
    return;
  }
  if (current.count >= AI_COMPARISON_LIMIT) {
    throw new TRPCError({ code: "TOO_MANY_REQUESTS", message: "Too many AI comparisons. Please wait a minute and try again." });
  }
  current.count += 1;
}

function enforceContactRateLimit(key: string) {
  const now = Date.now();
  const current = contactRate.get(key);
  if (!current || now - current.startedAt >= 60 * 60_000) {
    contactRate.set(key, { startedAt: now, count: 1 });
    return;
  }
  if (current.count >= 3) {
    throw new TRPCError({ code: "TOO_MANY_REQUESTS", message: "Please wait before sending another message." });
  }
  current.count += 1;
}

function pruneAiConsentTokens(now = Date.now()) {
  for (const [token, value] of Array.from(aiConsentTokens.entries())) {
    if (value.used || value.expiresAt <= now) aiConsentTokens.delete(token);
  }
}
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

  contact: router({
    submit: publicProcedure
      .input(z.object({
        name: z.string().trim().min(1, "Please enter your name.").max(120),
        email: z.string().trim().email("Please enter a valid email address.").max(320),
        subject: z.string().trim().min(1, "Please enter a subject.").max(160),
        message: z.string().trim().min(10, "Please include a little more detail.").max(4_000),
        website: z.string().max(0).optional().default(""),
      }))
      .mutation(async ({ ctx, input }) => {
        enforceContactRateLimit(`contact:${requesterKey(ctx.req)}`);
        if (input.website) return { accepted: true as const };
        const delivered = await notifyOwner({
          title: `SpeechBuddy contact form: ${input.subject}`,
          content: [
            "New message from the SpeechBuddy Contact Us form.",
            "To: docsheraz@gmail.com",
            `From: ${input.name} <${input.email}>`,
            `Subject: ${input.subject}`,
            "",
            input.message,
          ].join("\n"),
        });
        if (!delivered) {
          throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "We could not send your message right now. Please try again later." });
        }
        return { accepted: true as const };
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
    requestComparisonConsent: publicProcedure
      .input(z.object({ targetWord: z.string().trim().min(1).max(80), parentConsent: z.literal(true) }))
      .mutation(({ ctx, input }) => {
        enforceAiRateLimit(`consent:${requesterKey(ctx.req)}`);
        pruneAiConsentTokens();
        const token = randomUUID();
        const expiresAt = Date.now() + AI_CONSENT_TTL_MS;
        aiConsentTokens.set(token, { targetWord: input.targetWord.toLocaleLowerCase(), expiresAt, used: false });
        return { token, expiresAt };
      }),

    comparePronunciation: publicProcedure
      .input(z.object({
        targetWord: z.string().trim().min(1).max(80),
        audioBase64: z.string().regex(/^[A-Za-z0-9+/]+={0,2}$/).min(1).max(7_000_000),
        mimeType: z.enum(["audio/webm", "audio/wav", "audio/ogg", "audio/mp4", "audio/mpeg"]).default("audio/webm"),
        parentConsent: z.literal(true),
        consentToken: z.string().uuid(),
      }))
      .mutation(async ({ ctx, input }) => {
        enforceAiRateLimit(`compare:${requesterKey(ctx.req)}`);
        pruneAiConsentTokens();
        const consent = aiConsentTokens.get(input.consentToken);
        if (!consent || consent.used || consent.expiresAt <= Date.now() || consent.targetWord !== input.targetWord.toLocaleLowerCase()) {
          throw new TRPCError({ code: "FORBIDDEN", message: "Please confirm parent consent again before sending this recording." });
        }
        consent.used = true;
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
        const wordMatchStatus = transcriptionMatchesExpectedWord(input.targetWord, transcription)
          ? "expected_word_transcribed"
          : transcription
            ? "different_or_unclear_word_transcribed"
            : "no_clear_word_transcribed";
        return {
          transcription,
          wordMatchStatus,
          syllableCues: transcriptionSyllableCues(input.targetWord, transcription),
          label: "AI-assisted word-match cue",
          reviewMessage: wordMatchStatus === "expected_word_transcribed"
            ? "The AI transcription matched the expected word. This is not confirmation that the target sound was accurate or undistorted."
            : "The AI transcription did not clearly match the expected word. This does not identify which sound was different or establish that the child produced it incorrectly.",
          limitation: "This one-time AI transcription cue is not an articulation-accuracy judgment, a clinical assessment, diagnosis, or pass/fail score. A qualified speech-language professional should listen and guide practice when a parent is uncertain. Audio and transcript are not saved by SpeechBuddy after this response.",
        };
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
     * Returns the authenticated user's child profile, milestones, available
     * stars, and 7-day practice activity for the parent overview.
     */
    getAllProfiles: protectedProcedure.query(async ({ ctx }) => {
      const profiles = await getAllChildProfiles(ctx.user.id);
      const enriched = await Promise.all(
        profiles.map(async (p) => {
          const [milestones, weeklyActivity] = await Promise.all([
            getEarnedMilestones(p.userId),
            getWeeklyActivity(p.userId, 7),
          ]);
          return {
            ...p,
            availableStars: p.totalStars - p.spentStars,
            milestonesEarned: milestones.length,
            milestones,
            weeklyActivity,
          };
        })
      );
      return enriched;
    }),

    /**
     * Returns 7-day per-day voice attempt counts for the authenticated user.
     */
    getWeeklyActivity: protectedProcedure.query(async ({ ctx }) => {
      return getWeeklyActivity(ctx.user.id, 7);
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

function transcriptionMatchesExpectedWord(target: string, transcript: string) {
  const clean = (value: string) => value.toLowerCase().replace(/[^a-z]/g, "");
  const expected = clean(target);
  const heard = clean(transcript);
  return Boolean(expected && heard && (heard.includes(expected) || expected.includes(heard)));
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

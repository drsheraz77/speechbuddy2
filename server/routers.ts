import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { generateImage } from "./_core/imageGeneration";
import { invokeLLM } from "./_core/llm";
import { notifyOwner } from "./_core/notification";
import { systemRouter } from "./_core/systemRouter";
import { paymentRouter } from "./paymentRouter";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { transcribeAudio, transcribeAudioBuffer } from "./_core/voiceTranscription";
import { storagePut } from "./storage";
import {
  STREAK_MILESTONES,
  checkAndAwardMilestone,
  createAccountDeletionRequest,
  getAllChildProfiles,
  getAllRewardItems,
  getEarnedMilestones,
  getExerciseCompletionKeys,
  getFullProfile,
  getPendingAccountDeletionRequest,
  getOrCreateProfile,
  getVoiceHistory,
  getVoiceStats,
  getWeeklyActivity,
  purchaseRewardItem,
  purchaseStreakFreeze,
  recordExerciseCompletion,
  saveVoiceAttempt,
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
      const completedKeys = await getExerciseCompletionKeys(ctx.user.id);
      return { completedKeys };
    }),

    complete: protectedProcedure
      .input(
        z.object({
          exerciseKey: z.enum(["rhyming", "sentences", "twisters", "pictures"]),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const result = await recordExerciseCompletion(ctx.user.id, input.exerciseKey);
        const completedKeys = await getExerciseCompletionKeys(ctx.user.id);
        return { ...result, completedKeys };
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

  // ─── Voice Exercise ────────────────────────────────────────────────────────────────
  voice: router({
    /**
     * Submit a voice recording for a target word.
     * 1. Uploads the base64 audio to S3.
     * 2. Calls Whisper to transcribe the audio.
     * 3. Calls the LLM to analyse phoneme accuracy and produce child-friendly feedback.
     * 4. Saves the attempt to the database.
     * 5. Returns structured feedback: transcription, score (0-100), phoneme breakdown, encouragement.
     */
    submitAttempt: publicProcedure
      .input(
        z.object({
          targetWord: z.string().min(1).max(128),
          targetPhonemes: z.string().optional(), // e.g. "r-æ-b-ɪ-t"
          audioBase64: z.string().min(1),        // base64-encoded webm/mp3
          mimeType: z.string().default("audio/webm"),
        })
      )
      .mutation(async ({ ctx, input }) => {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Parent-configured practice keeps recordings on this device and does not use automated speech scoring.",
        });

        // 1. Upload audio to S3
        const audioBuffer = Buffer.from(input.audioBase64, "base64");
        const userId = ctx.user?.id ?? 0;
        const audioKey = `voice-attempts/${userId ?? "guest"}/${Date.now()}.webm`;
        const { url: audioUrl } = await storagePut(audioKey, audioBuffer, input.mimeType);

        // Build an absolute URL for Whisper (it needs a fetchable URL)
        const absoluteAudioUrl = audioUrl.startsWith("http")
          ? audioUrl
          : `${process.env.VITE_FRONTEND_FORGE_API_URL ?? ""}/manus-storage/${audioKey}`;

        // 2. Transcribe with Whisper
        let transcription = "";
        try {
          const whisperResult = await transcribeAudio({
            audioUrl: absoluteAudioUrl,
            language: "en",
            prompt: `The child is trying to say the word: "${input.targetWord}". Transcribe exactly what they said.`,
          });
          if ("error" in whisperResult) {
            // Whisper failed – proceed with empty transcription so LLM can still give feedback
            console.warn("[Voice] Whisper error:", (whisperResult as { error?: unknown }).error);
          } else {
            transcription = (whisperResult as { text: string }).text.trim();
          }
        } catch (e) {
          console.warn("[Voice] Transcription exception:", e);
        }

        // 3. LLM phoneme analysis
        const phonemeHint = input.targetPhonemes
          ? `The phoneme breakdown of the target word is: ${input.targetPhonemes}.`
          : "";

        const llmPrompt = `You are a friendly, encouraging speech therapy assistant for children aged 2-8.

The child was asked to say the word: "${input.targetWord}".
${phonemeHint}
Whisper transcribed what they said as: "${transcription || "(nothing detected)"}"

Please analyse how well the child pronounced the target word and respond with a JSON object with these exact fields:
- "score": integer 0-100 (100 = perfect match, 0 = completely different)
- "phonemes": array of objects, each with { "phoneme": string, "status": "correct" | "close" | "needs_work", "tip": string (one short child-friendly tip, max 8 words) }
- "encouragement": string (one warm, child-friendly sentence, max 15 words, always positive)
- "tips": array of 1-2 short actionable tips for the parent (max 12 words each)
- "pronunciationSteps": array of step-by-step instructions on how to correctly say the full word "${input.targetWord}". Each step is an object with:
  - "step": integer (1, 2, 3...)
  - "instruction": string (one clear, child-friendly sentence describing mouth/tongue/lip/airflow position, max 15 words)
  - "emoji": string (one relevant emoji that visually represents the action, e.g. 👄 👅 💨 😮)
  Focus the steps on the sounds the child struggled with most. Provide 3-5 steps total.

If the transcription is empty or unclear, give a score of 20 and gentle encouragement to try again.
Respond ONLY with valid JSON. No markdown, no extra text.`;

        let score = 50;
        let feedbackObj: {
          score: number;
          phonemes: { phoneme: string; status: string; tip: string }[];
          encouragement: string;
          tips: string[];
          pronunciationSteps: { step: number; instruction: string; emoji: string }[];
        } = {
          score: 50,
          phonemes: [],
          encouragement: "Great effort! Keep practising!",
          tips: ["Practise saying the word slowly."],
          pronunciationSteps: [],
        };

        try {
          const llmResponse = await invokeLLM({
            messages: [
              { role: "system", content: "You are a speech therapy assistant. Respond only with valid JSON." },
              { role: "user", content: llmPrompt },
            ],
            response_format: {
              type: "json_schema",
              json_schema: {
                name: "speech_feedback",
                strict: true,
                schema: {
                  type: "object",
                  properties: {
                    score: { type: "integer" },
                    phonemes: {
                      type: "array",
                      items: {
                        type: "object",
                        properties: {
                          phoneme: { type: "string" },
                          status: { type: "string" },
                          tip: { type: "string" },
                        },
                        required: ["phoneme", "status", "tip"],
                        additionalProperties: false,
                      },
                    },
                    encouragement: { type: "string" },
                    tips: { type: "array", items: { type: "string" } },
                    pronunciationSteps: {
                      type: "array",
                      items: {
                        type: "object",
                        properties: {
                          step: { type: "integer" },
                          instruction: { type: "string" },
                          emoji: { type: "string" },
                        },
                        required: ["step", "instruction", "emoji"],
                        additionalProperties: false,
                      },
                    },
                  },
                  required: ["score", "phonemes", "encouragement", "tips", "pronunciationSteps"],
                  additionalProperties: false,
                },
              },
            },
          });

          const rawContent = llmResponse?.choices?.[0]?.message?.content;
          if (rawContent) {
            const parsed = JSON.parse(String(rawContent)) as typeof feedbackObj;
            feedbackObj = parsed;
            score = Math.max(0, Math.min(100, Number(parsed.score) || 50));
          }
        } catch (e) {
          console.warn("[Voice] LLM feedback error:", e);
        }

        // 4. Save attempt to database (skip for guests)
        const starsEarned = score >= 90 ? 3 : score >= 70 ? 2 : score >= 40 ? 1 : 0;
        let newStreak = 0;
        let newMilestone: number | null = null;

        if (userId) {
          await saveVoiceAttempt({
            userId,
            targetWord: input.targetWord,
            targetPhonemes: input.targetPhonemes,
            transcription,
            score,
            feedbackJson: JSON.stringify(feedbackObj),
            audioKey,
          });

          // 5. Award stars and streak credit based on score
          // 1 star ≥ 40 | 2 stars ≥ 70 | 3 stars ≥ 90
          const profile = await getOrCreateProfile(userId);
          const todayStr = new Date().toISOString().slice(0, 10);
          const lastDate = profile.lastActivityDate;

          newStreak = profile.currentStreak;
          let consumedFreeze = false;
          if (lastDate === todayStr) {
            // Already practiced today – streak unchanged
          } else if (lastDate === getPreviousDateStr(todayStr)) {
            newStreak += 1;
          } else if (profile.streakFreezeActive && lastDate) {
            const dayBeforeYesterday = getPreviousDateStr(getPreviousDateStr(todayStr));
            if ((lastDate ?? "") >= dayBeforeYesterday) {
              consumedFreeze = true;
              newStreak += 1;
            } else {
              newStreak = 1;
            }
          } else {
            newStreak = 1;
          }

          const newLongest = Math.max(profile.longestStreak, newStreak);
          await updateProfile(userId as number, {
            totalStars: profile.totalStars + starsEarned,
            currentStreak: newStreak,
            longestStreak: newLongest,
            lastActivityDate: todayStr,
            exercisesCompleted: profile.exercisesCompleted + 1,
            ...(consumedFreeze ? { streakFreezeActive: false } : {}),
          });

          newMilestone = await checkAndAwardMilestone(userId as number, newStreak);
        }

        // 6. Return structured feedback + reward info
        return {
          transcription,
          score,
          feedback: feedbackObj,
          audioKey,
          starsEarned,
          newStreak,
          newMilestone,
        };
      }),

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
        return {
          transcription,
          similarityPercent: transcriptionSimilarity(input.targetWord, transcription),
          syllableCues: transcriptionSyllableCues(input.targetWord, transcription),
          label: "Practice transcription similarity",
          limitation: "These are limited transcription-based syllable cues for a parent to review, not findings of a child’s mispronunciation, a clinical assessment, diagnosis, or pass/fail score. Audio and transcript are not saved by SpeechBuddy after this response.",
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

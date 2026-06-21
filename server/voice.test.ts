/**
 * Tests for the voice exercise tRPC procedures.
 * We mock the transcribeAudio, invokeLLM, storagePut, and saveVoiceAttempt
 * dependencies so the tests run without real network calls.
 */
import { describe, expect, it, vi, beforeEach } from "vitest";
import { TRPCError } from "@trpc/server";
import type { TrpcContext } from "./_core/context";

// ── Mocks ──────────────────────────────────────────────────────────────────────

vi.mock("./_core/voiceTranscription", () => ({
  transcribeAudio: vi.fn().mockResolvedValue({ text: "rabbit", language: "en", duration: 1.2, segments: [], task: "transcribe" }),
}));

vi.mock("./_core/llm", () => ({
  invokeLLM: vi.fn().mockResolvedValue({
    choices: [{
      message: {
        content: JSON.stringify({
          score: 85,
          phonemes: [
            { phoneme: "r", status: "correct", tip: "Good job!" },
            { phoneme: "æ", status: "close",   tip: "Try opening your mouth more." },
          ],
          encouragement: "Amazing effort, keep going!",
          tips: ["Practise the 'r' sound slowly."],
          pronunciationSteps: [
            { step: 1, instruction: "Put the tip of your tongue behind your top teeth.", emoji: "👅" },
            { step: 2, instruction: "Curl your tongue back slightly and say 'r'.", emoji: "👄" },
            { step: 3, instruction: "Let air flow smoothly — don't stop it!", emoji: "💨" },
          ],
        }),
      },
    }],
  }),
}));

vi.mock("./storage", () => ({
  storagePut: vi.fn().mockResolvedValue({ key: "voice-attempts/1/123.webm", url: "/manus-storage/voice-attempts/1/123.webm" }),
}));

vi.mock("./db", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./db")>();
  return {
    ...actual,
    saveVoiceAttempt: vi.fn().mockResolvedValue(undefined),
    getVoiceStats: vi.fn().mockResolvedValue({
      totalAttempts: 5,
      averageScore: 78,
      bestWord: "rabbit",
      bestScore: 95,
    }),
    getVoiceHistory: vi.fn().mockResolvedValue([
      {
        id: 1,
        userId: 1,
        targetWord: "rabbit",
        targetPhonemes: "r-æ-b-ɪ-t",
        transcription: "rabbit",
        score: 85,
        feedbackJson: JSON.stringify({ score: 85, phonemes: [], encouragement: "Great!", tips: [] }),
        audioKey: "voice-attempts/1/123.webm",
        createdAt: new Date(),
      },
    ]),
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

// ── Tests ──────────────────────────────────────────────────────────────────────

describe("voice.submitAttempt", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns transcription, score, and structured feedback on success", async () => {
    const { appRouter } = await import("./routers");
    const caller = appRouter.createCaller(makeCtx());

    const result = await caller.voice.submitAttempt({
      targetWord: "rabbit",
      targetPhonemes: "r-æ-b-ɪ-t",
      audioBase64: Buffer.from("fake-audio").toString("base64"),
      mimeType: "audio/webm",
    });

    expect(result.transcription).toBe("rabbit");
    expect(result.score).toBe(85);
    expect(result.feedback.encouragement).toBe("Amazing effort, keep going!");
    expect(result.feedback.phonemes).toHaveLength(2);
    expect(result.feedback.phonemes[0]?.status).toBe("correct");
    // Stars: score 85 ≥ 70 → 2 stars
    expect(result.starsEarned).toBe(2);
    expect(result.newStreak).toBeGreaterThanOrEqual(1);
  });

  it("awards correct stars based on score thresholds", async () => {
    const { invokeLLM } = await import("./_core/llm");
    const { appRouter } = await import("./routers");
    const caller = appRouter.createCaller(makeCtx());

    // Score 92 → 3 stars
    vi.mocked(invokeLLM).mockResolvedValueOnce({
      choices: [{ message: { content: JSON.stringify({ score: 92, phonemes: [], encouragement: "Perfect!", tips: [], pronunciationSteps: [] }) } }],
    });
    const r3 = await caller.voice.submitAttempt({ targetWord: "cat", audioBase64: Buffer.from("x").toString("base64"), mimeType: "audio/webm" });
    expect(r3.starsEarned).toBe(3);

    // Score 55 → 1 star
    vi.mocked(invokeLLM).mockResolvedValueOnce({
      choices: [{ message: { content: JSON.stringify({ score: 55, phonemes: [], encouragement: "Good try!", tips: [], pronunciationSteps: [] }) } }],
    });
    const r1 = await caller.voice.submitAttempt({ targetWord: "dog", audioBase64: Buffer.from("x").toString("base64"), mimeType: "audio/webm" });
    expect(r1.starsEarned).toBe(1);

    // Score 20 → 0 stars
    vi.mocked(invokeLLM).mockResolvedValueOnce({
      choices: [{ message: { content: JSON.stringify({ score: 20, phonemes: [], encouragement: "Try again!", tips: [], pronunciationSteps: [] }) } }],
    });
    const r0 = await caller.voice.submitAttempt({ targetWord: "bus", audioBase64: Buffer.from("x").toString("base64"), mimeType: "audio/webm" });
    expect(r0.starsEarned).toBe(0);
  });

  it("still returns feedback when Whisper returns an error (graceful degradation)", async () => {
    const { transcribeAudio } = await import("./_core/voiceTranscription");
    vi.mocked(transcribeAudio).mockResolvedValueOnce({
      error: "Transcription failed",
      code: "TRANSCRIPTION_FAILED",
    });

    const { appRouter } = await import("./routers");
    const caller = appRouter.createCaller(makeCtx());

    const result = await caller.voice.submitAttempt({
      targetWord: "apple",
      audioBase64: Buffer.from("fake-audio").toString("base64"),
      mimeType: "audio/webm",
    });

    // Should still get LLM feedback even without transcription
    expect(result.score).toBe(85);
    expect(result.feedback).toBeDefined();
    expect(result.transcription).toBe(""); // empty when Whisper fails
  });

  it("returns pronunciationSteps with mouth/tongue/airflow guidance", async () => {
    const { appRouter } = await import("./routers");
    const caller = appRouter.createCaller(makeCtx());

    const result = await caller.voice.submitAttempt({
      targetWord: "rabbit",
      audioBase64: Buffer.from("fake-audio").toString("base64"),
      mimeType: "audio/webm",
    });

    expect(result.feedback.pronunciationSteps).toBeDefined();
    expect(result.feedback.pronunciationSteps).toHaveLength(3);
    expect(result.feedback.pronunciationSteps![0]).toMatchObject({
      step: 1,
      emoji: "👅",
    });
    expect(typeof result.feedback.pronunciationSteps![0]!.instruction).toBe("string");
  });

  it("saves the attempt to the database", async () => {
    const { saveVoiceAttempt } = await import("./db");
    const { appRouter } = await import("./routers");
    const caller = appRouter.createCaller(makeCtx());

    await caller.voice.submitAttempt({
      targetWord: "cat",
      audioBase64: Buffer.from("fake-audio").toString("base64"),
      mimeType: "audio/webm",
    });

    expect(saveVoiceAttempt).toHaveBeenCalledOnce();
    expect(vi.mocked(saveVoiceAttempt).mock.calls[0]?.[0]).toMatchObject({
      userId: 1,
      targetWord: "cat",
      score: 85,
    });
  });
});

describe("voice.getHistory", () => {
  it("returns the last 10 attempts with parsed feedback", async () => {
    const { appRouter } = await import("./routers");
    const caller = appRouter.createCaller(makeCtx());

    const history = await caller.voice.getHistory();

    expect(history).toHaveLength(1);
    expect(history[0]?.targetWord).toBe("rabbit");
    expect(history[0]?.feedback).toMatchObject({ score: 85 });
  });
});

describe("voice.stats", () => {
  it("returns totalAttempts, averageScore, bestWord, and bestScore", async () => {
    const { appRouter } = await import("./routers");
    const caller = appRouter.createCaller(makeCtx());

    const stats = await caller.voice.stats();

    expect(stats.totalAttempts).toBe(5);
    expect(stats.averageScore).toBe(78);
    expect(stats.bestWord).toBe("rabbit");
    expect(stats.bestScore).toBe(95);
  });
});

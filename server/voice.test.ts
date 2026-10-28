import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import type { TrpcContext } from "./_core/context";

vi.mock("./_core/voiceTranscription", () => ({ transcribeAudioBuffer: vi.fn() }));

function makeCtx(): TrpcContext {
  return {
    user: { id: 1, openId: "test", name: "Parent", email: "parent@example.com", loginMethod: "manus", role: "user", createdAt: new Date(), updatedAt: new Date(), lastSignedIn: new Date() },
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
  };
}

const routerSource = readFileSync(resolve(import.meta.dirname, "routers.ts"), "utf8");

describe("voice practice privacy safeguards", () => {
  it("removes the inactive automated scoring, upload, and persistence route", () => {
    expect(routerSource).not.toContain("submitAttempt:");
    expect(routerSource).not.toContain("voice-attempts/");
    expect(routerSource).not.toContain("saveVoiceAttempt(");
    expect(routerSource).not.toContain("invokeLLM");
    expect(routerSource).not.toContain("transcribeAudio(");
  });

  it("requires parent consent and returns a non-persistent AI word-match cue without an articulation verdict", async () => {
    const { appRouter } = await import("./routers");
    const { transcribeAudioBuffer } = await import("./_core/voiceTranscription");
    vi.mocked(transcribeAudioBuffer).mockResolvedValue({ task: "transcribe", text: "cat", language: "en", duration: 0.4, segments: [] });
    const caller = appRouter.createCaller(makeCtx());
    const consent = await caller.voice.requestComparisonConsent({ targetWord: "cat", parentConsent: true });

    const firstResult = await caller.voice.comparePronunciation({ targetWord: "cat", audioBase64: "YXVkaW8=", mimeType: "audio/webm", parentConsent: true, consentToken: consent.token });
    expect(firstResult).toMatchObject({
      transcription: "cat",
      wordMatchStatus: "expected_word_transcribed",
      syllableCues: [{ syllable: "cat", status: "heard" }],
      label: "AI-assisted word-match cue",
    });
    expect(firstResult).not.toHaveProperty("similarityPercent");
    expect(firstResult.reviewMessage).toContain("not confirmation that the target sound was accurate");
    expect(firstResult.limitation).toContain("not an articulation-accuracy judgment");
    expect(transcribeAudioBuffer).toHaveBeenCalledOnce();
  });

  it("does not expose the remote comparison without an explicit parent consent literal", async () => {
    const { appRouter } = await import("./routers");
    const caller = appRouter.createCaller(makeCtx());
    await expect(caller.voice.requestComparisonConsent({ targetWord: "cat", parentConsent: false as true })).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  it("rejects reuse of a one-time consent token before any second transcription", async () => {
    const { appRouter } = await import("./routers");
    const { transcribeAudioBuffer } = await import("./_core/voiceTranscription");
    vi.mocked(transcribeAudioBuffer).mockResolvedValue({ task: "transcribe", text: "cat", language: "en", duration: 0.4, segments: [] });
    const caller = appRouter.createCaller(makeCtx());
    const consent = await caller.voice.requestComparisonConsent({ targetWord: "cat", parentConsent: true });
    const input = { targetWord: "cat", audioBase64: "YXVkaW8=", mimeType: "audio/webm" as const, parentConsent: true as const, consentToken: consent.token };

    await caller.voice.comparePronunciation(input);
    await expect(caller.voice.comparePronunciation(input)).rejects.toMatchObject({ code: "FORBIDDEN" });
  });
});

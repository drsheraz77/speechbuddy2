import { describe, expect, it, vi } from "vitest";
import type { TrpcContext } from "./_core/context";

vi.mock("./storage", () => ({ storagePut: vi.fn() }));
vi.mock("./_core/voiceTranscription", () => ({ transcribeAudio: vi.fn(), transcribeAudioBuffer: vi.fn() }));
vi.mock("./_core/llm", () => ({ invokeLLM: vi.fn() }));

function makeCtx(): TrpcContext {
  return {
    user: { id: 1, openId: "test", name: "Parent", email: "parent@example.com", loginMethod: "manus", role: "user", createdAt: new Date(), updatedAt: new Date(), lastSignedIn: new Date() },
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
  };
}

describe("voice.submitAttempt privacy safeguard", () => {
  it("blocks server audio upload and automated speech scoring", async () => {
    const { appRouter } = await import("./routers");
    const { storagePut } = await import("./storage");
    const { transcribeAudio } = await import("./_core/voiceTranscription");
    const { invokeLLM } = await import("./_core/llm");
    const caller = appRouter.createCaller(makeCtx());

    await expect(caller.voice.submitAttempt({ targetWord: "cat", audioBase64: "YXVkaW8=", mimeType: "audio/webm" })).rejects.toMatchObject({
      code: "FORBIDDEN",
      message: expect.stringContaining("on this device"),
    });
    expect(storagePut).not.toHaveBeenCalled();
    expect(transcribeAudio).not.toHaveBeenCalled();
    expect(invokeLLM).not.toHaveBeenCalled();
  });

  it("requires parent consent and returns a non-persistent transcription similarity cue", async () => {
    const { appRouter } = await import("./routers");
    const { transcribeAudioBuffer } = await import("./_core/voiceTranscription");
    vi.mocked(transcribeAudioBuffer).mockResolvedValue({ task: "transcribe", text: "cat", language: "en", duration: 0.4, segments: [] });
    const caller = appRouter.createCaller(makeCtx());

    await expect(caller.voice.comparePronunciation({ targetWord: "cat", audioBase64: "YXVkaW8=", mimeType: "audio/webm", parentConsent: true })).resolves.toMatchObject({
      transcription: "cat",
      similarityPercent: 100,
      syllableCues: [{ syllable: "cat", status: "heard" }],
      label: "Practice transcription similarity",
    });
    expect(transcribeAudioBuffer).toHaveBeenCalledOnce();
  });

  it("does not expose the remote comparison without an explicit parent consent literal", async () => {
    const { appRouter } = await import("./routers");
    const caller = appRouter.createCaller(makeCtx());
    await expect(caller.voice.comparePronunciation({ targetWord: "cat", audioBase64: "YXVkaW8=", mimeType: "audio/webm", parentConsent: false as true })).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });
});

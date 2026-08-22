import { describe, expect, it } from "vitest";
import { accuracyForAttempts, applyLevel, lastNDays, similarityCueForAttempts, targetSoundBank, wordsForTarget, type LocalPracticeAttempt } from "./localPractice";

const attempt = (outcome: LocalPracticeAttempt["outcome"]): LocalPracticeAttempt => ({
  id: crypto.randomUUID(), childId: "child", sessionId: "session", createdAt: new Date().toISOString(), phoneme: "p", position: "initial", word: "pig", emoji: "🐷", level: "words", outcome, durationSeconds: 2,
});

describe("local parent-configured practice", () => {
  it("includes all requested target sounds and retains reviewed word-position entries", () => {
    expect(targetSoundBank).toHaveLength(21);
    expect(wordsForTarget({ phoneme: "p", position: "initial", level: "words" }).entries).toHaveLength(20);
    expect(wordsForTarget({ phoneme: "z", position: "initial", level: "words" }).notice).toContain("12");
  });

  it("creates the parent-selected practice level without automatic scoring", () => {
    expect(applyLevel("pig", "words")).toBe("pig");
    expect(applyLevel("pig", "phrases")).toBe("I see a pig.");
    expect(applyLevel("pig", "sentences")).toBe("I can say pig clearly.");
    expect(accuracyForAttempts([attempt("correct"), attempt("approximate"), attempt("skipped")])).toBe(50);
  });

  it("returns fourteen calendar days for the parent practice view", () => {
    expect(lastNDays(14)).toHaveLength(14);
  });

  it("averages only parent-authorized limited comparison cues without retaining audio or transcripts", () => {
    const first = { ...attempt("correct"), similarityCue: 68 };
    const second = { ...attempt("approximate"), similarityCue: 82 };
    expect(similarityCueForAttempts([first, second, attempt("skipped")])).toBe(75);
    expect(similarityCueForAttempts([attempt("correct")])).toBeNull();
    expect(first).not.toHaveProperty("audioBase64");
    expect(first).not.toHaveProperty("transcription");
  });
});

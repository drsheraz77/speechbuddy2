import { describe, expect, it } from "vitest";
import { accuracyForAttempts, applyLevel, lastNDays, targetSoundBank, wordsForTarget, type LocalPracticeAttempt } from "../client/src/lib/localPractice";

const attempt = (outcome: LocalPracticeAttempt["outcome"]): LocalPracticeAttempt => ({
  id: crypto.randomUUID(), childId: "child", sessionId: "session", createdAt: new Date().toISOString(), phoneme: "p", position: "initial", word: "pig", emoji: "🐷", level: "words", outcome, durationSeconds: 2,
});

describe("local parent-configured practice", () => {
  it("includes every requested target sound and reviewed word-position entries", () => {
    expect(targetSoundBank).toHaveLength(21);
    expect(wordsForTarget({ phoneme: "p", position: "initial", level: "words" }).entries).toHaveLength(20);
    expect(wordsForTarget({ phoneme: "z", position: "initial", level: "words" }).notice).toContain("12");
  });

  it("uses parent-selected practice levels without automatic speech scoring", () => {
    expect(applyLevel("pig", "words")).toBe("pig");
    expect(applyLevel("pig", "phrases")).toBe("I see a pig.");
    expect(applyLevel("pig", "sentences")).toBe("I can say pig clearly.");
    expect(accuracyForAttempts([attempt("correct"), attempt("approximate"), attempt("skipped")])).toBe(50);
  });

  it("returns fourteen calendar days for the local parent trend view", () => {
    expect(lastNDays(14)).toHaveLength(14);
  });
});

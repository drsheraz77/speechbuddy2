import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { buildClinicianReviewNote, type LocalPracticeAttempt } from "../client/src/lib/localPractice";

const root = resolve(import.meta.dirname, "..");
const parentSetup = readFileSync(resolve(root, "client/src/pages/ParentPracticeSetup.tsx"), "utf8");
const targetPractice = readFileSync(resolve(root, "client/src/pages/TargetPractice.tsx"), "utf8");
const seekHelp = readFileSync(resolve(root, "client/src/pages/WhenToSeekHelp.tsx"), "utf8");

describe("parent sound-accuracy guidance and clinician review", () => {
  const attempts: LocalPracticeAttempt[] = [{ id: "attempt-1", childId: "child-1", sessionId: "session-1", createdAt: "2026-08-25T12:00:00.000Z", phoneme: "r", position: "initial", word: "red", emoji: "🔴", level: "words", outcome: "approximate", durationSeconds: 2 }];

  it("creates a clinician review note that preserves local-only recording boundaries", () => {
    const note = buildClinicianReviewNote([{ phoneme: "r", position: "initial", level: "words" }], attempts);
    expect(note).toContain("SpeechBuddy parent-prepared practice note");
    expect(note).toContain("no recording, transcript, automated score, diagnosis, or child name");
    expect(note).toContain("/r/ (initial, words)");
    expect(note).toContain("Parent marks (not verified by SpeechBuddy)");
    expect(note).toContain("Please listen in person or to parent-controlled device playback");
  });

  it("makes the accuracy limitation and trained-listener handoff visible in parent and practice views", () => {
    expect(parentSetup).toContain("Check sound accuracy with a trained listener");
    expect(parentSetup).toContain("does not verify whether a sound such as /r/ is accurate");
    expect(parentSetup).toContain("pause repeated drill practice");
    expect(parentSetup).toContain("Copy clinician review note");
    expect(parentSetup).toContain("does not upload or attach audio");
    expect(targetPractice).toContain("Accuracy check for parents");
    expect(targetPractice).toContain("SpeechBuddy cannot confirm whether this sound is accurate");
    expect(targetPractice).toContain("Parent mark: sounds right to me");
    expect(seekHelp).toContain("When you are unsure about a target sound");
  });
});

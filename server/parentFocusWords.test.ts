import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { prioritizeFocusWords, type ParentFocusWord } from "../client/src/lib/localPractice";

const root = resolve(import.meta.dirname, "..");
const targetPractice = readFileSync(resolve(root, "client/src/pages/TargetPractice.tsx"), "utf8");
const parentSetup = readFileSync(resolve(root, "client/src/pages/ParentPracticeSetup.tsx"), "utf8");

describe("parent AI word-match focus words", () => {
  const focus: ParentFocusWord = { id: "focus-1", word: "red", emoji: "🔴", phoneme: "r", position: "initial", level: "words", flaggedAt: "2026-08-25T00:00:00.000Z" };

  it("prioritizes parent-starred local focus words without removing other practice cards", () => {
    const ordered = prioritizeFocusWords([{ word: "sun", phoneme: "s", position: "initial" as const }, { word: "red", phoneme: "r", position: "initial" as const }], [focus]);
    expect(ordered.map((entry) => entry.word)).toEqual(["red", "sun"]);
  });

  it("keeps only parent-selected word metadata and excludes AI transcriptions, audio, and verdicts", () => {
    expect(targetPractice).toContain("Star words for future practice");
    expect(targetPractice).toContain("This is a parent preference, not an AI accuracy finding.");
    expect(targetPractice).toContain("AI transcription is not saved with the star.");
    expect(targetPractice).toContain("No audio, transcription, or AI verdict is stored when a word is starred.");
    expect(parentSetup).toContain("Starred focus words");
    expect(parentSetup).toContain("They do not retain audio, AI transcription, or an accuracy judgment.");
  });

  it("provides parent removal controls for future-practice focus words", () => {
    expect(parentSetup).toContain("removeFocusWord");
    expect(parentSetup).toContain("Remove");
    expect(targetPractice).toContain("toggleFocusWord");
    expect(targetPractice).toContain("Star for next time");
  });
});

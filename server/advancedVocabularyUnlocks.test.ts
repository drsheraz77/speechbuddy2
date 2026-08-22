import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { ADVANCED_VOCABULARY_PACKS, advancedVocabularyUnlockProgress, advancedWordsForTarget, newlyUnlockedAdvancedPack, type TargetSelection } from "../client/src/lib/localPractice";

const root = resolve(import.meta.dirname, "..");
const parentSetupSource = readFileSync(resolve(root, "client/src/pages/ParentPracticeSetup.tsx"), "utf8");
const targetPracticeSource = readFileSync(resolve(root, "client/src/pages/TargetPractice.tsx"), "utf8");
const target: TargetSelection = { phoneme: "r", position: "initial", level: "words" };

describe("optional advanced vocabulary streak unlocks", () => {
  it("keeps optional packs unavailable until their local practice milestone, while core routing remains separate", () => {
    expect(advancedWordsForTarget(target, 0)).toEqual([]);
    expect(advancedWordsForTarget(target, 3)).toEqual([]);
    expect(advancedWordsForTarget(target, 7).map((entry) => entry.word)).toContain("rocket");
    expect(advancedWordsForTarget(target, 14).map((entry) => entry.word)).toContain("rainbow");
    expect(ADVANCED_VOCABULARY_PACKS.map((pack) => pack.unlockAtDays)).toEqual([3, 7, 14, 30]);
  });

  it("presents packs as optional and states that core practice remains available", () => {
    expect(parentSetupSource).toContain("Core target words are always available");
    expect(parentSetupSource).toContain("not a requirement or a measure of speech ability");
    expect(parentSetupSource).toContain("Optional advanced vocabulary");
  });

  it("calculates distance to the next optional vocabulary pack and renders an accessible progress bar", () => {
    expect(advancedVocabularyUnlockProgress(0)).toMatchObject({ progressPercent: 0, daysRemaining: 3, nextPack: { id: "curious-creatures" } });
    expect(advancedVocabularyUnlockProgress(3)).toMatchObject({ progressPercent: 43, daysRemaining: 4, nextPack: { id: "brave-builders" } });
    expect(advancedVocabularyUnlockProgress(30)).toMatchObject({ progressPercent: 100, daysRemaining: 0, nextPack: null });
    expect(parentSetupSource).toContain("Advanced vocabulary unlock progress");
    expect(parentSetupSource).toContain("of the way to the next optional list");
  });

  it("detects each optional pack only on its first local milestone crossing", () => {
    expect(newlyUnlockedAdvancedPack(2, 3)?.id).toBe("curious-creatures");
    expect(newlyUnlockedAdvancedPack(3, 3)).toBeNull();
    expect(newlyUnlockedAdvancedPack(6, 7, ["curious-creatures"])?.id).toBe("brave-builders");
    expect(newlyUnlockedAdvancedPack(6, 7, ["curious-creatures", "brave-builders"])).toBeNull();
  });

  it("renders a parent-facing celebration share action without placing child details or recordings in the share text", () => {
    expect(targetPracticeSource).toContain("Optional vocabulary ready");
    expect(targetPracticeSource).toContain("Share achievement");
    expect(targetPracticeSource).toContain("navigator.share");
    expect(targetPracticeSource).toContain("navigator.clipboard.writeText");
    expect(targetPracticeSource).toContain("never a child’s name, recording, or score");
  });
});

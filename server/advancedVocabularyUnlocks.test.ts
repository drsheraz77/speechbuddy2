import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { ADVANCED_VOCABULARY_PACKS, advancedWordsForTarget, type TargetSelection } from "../client/src/lib/localPractice";

const root = resolve(import.meta.dirname, "..");
const parentSetupSource = readFileSync(resolve(root, "client/src/pages/ParentPracticeSetup.tsx"), "utf8");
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
});

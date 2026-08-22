import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(import.meta.dirname, "..");
const exercisesPage = readFileSync(resolve(root, "client/src/pages/Exercises.tsx"), "utf8");
const voicePage = readFileSync(resolve(root, "client/src/pages/VoiceExercise.tsx"), "utf8");

function entryCount(source: string, name: string) {
  const block = source.match(new RegExp(`const ${name}:[^=]*= \\[([\\s\\S]*?)\\n\\];`))?.[1] ?? "";
  return (block.match(/\{ (?:word|sentence|text):/g) ?? []).length;
}

describe("expanded exercise catalogues", () => {
  it("keeps every web exercise section stocked with at least twelve activities", () => {
    expect(entryCount(exercisesPage, "RHYMING_ROUNDS")).toBeGreaterThanOrEqual(12);
    expect(entryCount(exercisesPage, "SENTENCES")).toBeGreaterThanOrEqual(24);
    expect(entryCount(exercisesPage, "TWISTERS")).toBeGreaterThanOrEqual(15);
    expect(entryCount(exercisesPage, "PICTURES")).toBeGreaterThanOrEqual(24);
  });

  it("keeps voice practice balanced at twenty-four words for each difficulty", () => {
    expect(entryCount(voicePage, "WORD_BANK")).toBeGreaterThanOrEqual(72);
    expect((voicePage.match(/level: "Easy"/g) ?? [])).toHaveLength(24);
    expect((voicePage.match(/level: "Medium"/g) ?? [])).toHaveLength(24);
    expect((voicePage.match(/level: "Hard"/g) ?? [])).toHaveLength(24);
  });
});

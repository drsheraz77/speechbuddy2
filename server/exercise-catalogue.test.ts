import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { dailyExerciseSetForDate } from "../client/src/pages/Exercises";

const root = resolve(import.meta.dirname, "..");
const exercisesPage = readFileSync(resolve(root, "client/src/pages/Exercises.tsx"), "utf8");
const localPracticeSource = readFileSync(resolve(root, "client/src/lib/localPractice.ts"), "utf8");
const targetSoundBank = JSON.parse(readFileSync(resolve(root, "client/src/data/target-sound-word-bank.json"), "utf8")) as Array<{
  phoneme: string;
  positions: Record<"initial" | "medial" | "final", Array<unknown>>;
  unavailable: Partial<Record<"initial" | "medial" | "final", string>>;
}>;

function entryCount(source: string, name: string) {
  const block = source.match(new RegExp(`const ${name}:[^=]*= \\[([\\s\\S]*?)\\n\\];`))?.[1] ?? "";
  return (block.match(/^(?:    word:|  \{ (?:word|sentence|text):)/gm) ?? []).length;
}

describe("expanded exercise catalogues", () => {
  it("keeps every web exercise section stocked after the 20-item expansion", () => {
    const counts = {
      rhyming: entryCount(exercisesPage, "RHYMING_ROUNDS"),
      sentences: entryCount(exercisesPage, "SENTENCES"),
      twisters: entryCount(exercisesPage, "TWISTERS"),
      pictures: entryCount(exercisesPage, "PICTURES"),
    };
    expect(counts).toEqual({ rhyming: 104, sentences: 115, twisters: 105, pictures: 133 });
    expect(Object.values(counts).reduce((total, count) => total + count, 0)).toBe(457);
  });

  it("keeps an editable local target-sound bank with clear short-list notices", () => {
    expect(localPracticeSource).toContain("targetSoundBank");
    expect(targetSoundBank).toHaveLength(21);
    for (const sound of targetSoundBank) {
      for (const position of ["initial", "medial", "final"] as const) {
        expect(sound.positions[position].length === 0 || sound.positions[position].length >= 20 || sound.unavailable[position]).toBeTruthy();
      }
    }
  });

  it("builds five unique, stable daily suggestions and rotates on a new date", () => {
    const date = new Date(2026, 11, 7);
    const first = dailyExerciseSetForDate(date);
    const sameDay = dailyExerciseSetForDate(new Date(2026, 11, 7, 23, 59));
    const nextDay = dailyExerciseSetForDate(new Date(2026, 11, 8));
    expect(first).toHaveLength(5);
    expect(new Set(first.map((item) => item.id)).size).toBe(5);
    expect(first).toEqual(sameDay);
    expect(nextDay.map((item) => item.id)).not.toEqual(first.map((item) => item.id));
    expect(exercisesPage).toContain("dailyExerciseSetForDate");
    expect(exercisesPage).toContain("daily_practice_set_item_started");
    expect(exercisesPage).toContain("Suggestions are selected on this device");
  });

  it("personalizes stable daily suggestions by parent-selected difficulty and picture interest", () => {
    const preferences = { difficulty: "Hard" as const, interest: "Animals" };
    const first = dailyExerciseSetForDate(new Date(2026, 11, 7), preferences);
    const sameDay = dailyExerciseSetForDate(new Date(2026, 11, 7, 23, 59), preferences);
    expect(first).toHaveLength(5);
    expect(new Set(first.map((item) => item.id)).size).toBe(5);
    expect(first).toEqual(sameDay);
    for (const item of first) {
      if (item.category === "pictures") expect(item.prompt).toContain("Animals");
      if (item.category === "sentences" || item.category === "twisters") expect(item.prompt).toContain("Hard");
    }
    expect(exercisesPage).toContain("speechbuddy_daily_practice_preferences_v1");
    expect(exercisesPage).toContain("daily_practice_preferences_saved");
    expect(exercisesPage).toContain("parent-controlled activity preference");
  });

  it("keeps the requested interest packs available to picture naming and daily preferences", () => {
    for (const pack of ["Transport", "Food", "School", "Bedtime"]) {
      expect(exercisesPage).toContain(`category: "${pack}"`);
    }
    expect(exercisesPage).toContain("Transport: \"Vehicles\"");
    expect(exercisesPage).toContain("Choose an interest pack");
    const bedtimeSet = dailyExerciseSetForDate(new Date(2026, 11, 7), { difficulty: "all", interest: "Bedtime" });
    expect(bedtimeSet).toHaveLength(5);
    for (const item of bedtimeSet) {
      if (item.category === "pictures") expect(item.prompt).toContain("Bedtime");
    }
  });
});

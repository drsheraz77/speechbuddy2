import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(import.meta.dirname, "..");
const exercisesSource = readFileSync(resolve(root, "client/src/pages/Exercises.tsx"), "utf8");
const targetPracticeSource = readFileSync(resolve(root, "client/src/pages/TargetPractice.tsx"), "utf8");
const pronunciationSource = readFileSync(resolve(root, "client/src/components/PronunciationButton.tsx"), "utf8");

describe("audited exercise flows", () => {
  it("keeps a clear, finite five-item completion path for every non-rhyming activity", () => {
    expect(exercisesSource).toContain("const EXERCISE_SESSION_ITEMS = 5");
    expect(exercisesSource).toContain("function ExerciseFinish");
    expect(exercisesSource).toContain("if (idx + 1 >= sessionTotal) { onComplete(); setFinished(true); return; }");
    expect(exercisesSource).toContain("Finish this set");
    expect(exercisesSource).toContain("Practise another set");
    expect(exercisesSource).not.toContain("onComplete(); setIdx((i) => (i + 1) % twisters.length)");
    expect(exercisesSource).not.toContain("onComplete();\n    setIdx((i) => (i + 1) % PICTURES.length)");
  });

  it("provides browser-local model playback and accessible state updates for guided exercises", () => {
    expect(exercisesSource).toContain('<PronunciationButton word={current.sentence} contentType="sentence"');
    expect(exercisesSource).toContain('<PronunciationButton word={current.text} contentType="phrase"');
    expect(exercisesSource).toContain('<PronunciationButton word={current.word} className="mt-0"');
    expect(exercisesSource).toContain('aria-live="polite"');
    expect(exercisesSource).toContain("aria-pressed={levelFilter === lv}");
    expect(pronunciationSource).toContain('contentType?: "word" | "phrase" | "sentence"');
    expect(pronunciationSource).toContain("nothing is recorded or uploaded");
    expect(exercisesSource).toContain("Audio model");
    expect(pronunciationSource).toContain("Hear the ${contentType}");
  });

  it("gives the newly added sentence and tongue-twister prompts explicit audio guidance", () => {
    expect(exercisesSource).toContain("audioCue?: string");
    expect(exercisesSource).toContain("The puppy found my blue sock.");
    expect(exercisesSource).toContain("Crisp crackers crackle while clever crabs crawl.");
    expect(exercisesSource).toContain("current.audioCue ??");
    expect(exercisesSource).toContain("contentType=\"sentence\"");
    expect(exercisesSource).toContain("contentType=\"phrase\"");
    expect(pronunciationSource).toContain("Plays locally; nothing is recorded or uploaded.");
  });

  it("keeps target practice parent-guided and allows an earlier gentle stopping point", () => {
    expect(targetPracticeSource).toContain("const finishSessionNow");
    expect(targetPracticeSource).toContain("Finish session");
    expect(targetPracticeSource).toContain("SpeechBuddy does not score the child");
    expect(targetPracticeSource).toContain("saveLocalRecording");
    expect(targetPracticeSource).toContain("AI word-match cue is off for this profile");
  });

  it("uses a clearer, keyboard-labelled hub design for each exercise entry", () => {
    expect(exercisesSource).toContain('aria-label={`Start ${card.title}`}');
    expect(exercisesSource).toContain("Your practice path");
    expect(exercisesSource).toContain("Choose a short practice set to begin");
    expect(exercisesSource).toContain("Parent-guided target practice");
    expect(exercisesSource).toContain("daily_challenge_complete");
    expect(exercisesSource).toContain("completeDailyChallenge");
    expect(exercisesSource).toContain("EXERCISE_BADGES");
    expect(exercisesSource).toContain("Badge earned");
    expect(exercisesSource).toContain("PICTURE_CATEGORIES");
    expect(exercisesSource).toContain('Transport: "Vehicles"');
    expect(exercisesSource).toContain("picture_interest_pack_selected");
    expect(exercisesSource).toContain("SessionProgress current={idx + 1}");
  });

  it("provides local search, category filters, and a no-results recovery state", () => {
    expect(exercisesSource).toContain('id="exercise-search"');
    expect(exercisesSource).toContain("Search exercises");
    expect(exercisesSource).toContain("Filter exercise categories");
    expect(exercisesSource).toContain("aria-pressed={exerciseFilter === value}");
    expect(exercisesSource).toContain("Showing {visibleExerciseCards.length} of {EXERCISE_CARDS.length} exercise categories");
    expect(exercisesSource).toContain("No exercise categories found");
    expect(exercisesSource).toContain("Reset search");
  });

  it("provides easy, medium, and hard difficulty filters for age-appropriate discovery", () => {
    expect(exercisesSource).toContain('type DifficultyLevel = "Easy" | "Medium" | "Hard"');
    expect(exercisesSource).toContain("difficultyLevels");
    expect(exercisesSource).toContain('aria-label="Filter exercise difficulty"');
    expect(exercisesSource).toContain('"all", "All levels"');
    expect(exercisesSource).toContain('"Easy", "Easy"');
    expect(exercisesSource).toContain('"Medium", "Medium"');
    expect(exercisesSource).toContain('"Hard", "Hard"');
    expect(exercisesSource).toContain("aria-pressed={difficultyFilter === value}");
    expect(exercisesSource).toContain("matchesDifficulty");
    expect(exercisesSource).toContain('setDifficultyFilter("all")');
  });

  it("offers a parent-controlled age-band recommendation without presenting it as an assessment", () => {
    expect(exercisesSource).toContain("recommendedDifficultyForAgeBand");
    expect(exercisesSource).toContain("saved {difficultyRecommendation.ageLabel} age band");
    expect(exercisesSource).toContain("This suggestion is not a developmental assessment");
    expect(exercisesSource).toContain("Use {difficultyRecommendation.level} suggestion");
    expect(exercisesSource).toContain("exercise_difficulty_recommendation_applied");
    expect(exercisesSource).toContain('href="/parent-practice"');
  });
});

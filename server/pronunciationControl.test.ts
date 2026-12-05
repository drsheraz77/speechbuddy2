import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(import.meta.dirname, "..");
const componentSource = readFileSync(resolve(root, "client/src/components/PronunciationButton.tsx"), "utf8");
const practiceSource = readFileSync(resolve(root, "client/src/pages/TargetPractice.tsx"), "utf8");

describe("local pronunciation control", () => {
  it("uses browser-native speech output with no network upload path", () => {
    expect(componentSource).toContain("SpeechSynthesisUtterance");
    expect(componentSource).toContain("window.speechSynthesis.speak");
    expect(componentSource).toContain("nothing is recorded or uploaded");
    expect(componentSource).not.toContain("fetch(");
  });

  it("provides an accessible fallback and appears beside the target practice word", () => {
    expect(componentSource).toContain("Audio pronunciation is unavailable in this browser");
    expect(componentSource).toContain("aria-label={`Hear the pronunciation of ${word}`}");
    expect(practiceSource).toContain("<PronunciationButton word={card.word");
  });

  it("offers a clearly labelled reduced-speed local model playback option", () => {
    expect(componentSource).toContain('playbackSpeed === "slow" ? 0.5 : 0.78');
    expect(componentSource).toContain("Hear slowly");
    expect(componentSource).toContain("Hear ${word} slowly, syllable by syllable");
    expect(componentSource).toContain("nothing is recorded or uploaded");
  });

  it("tracks and exposes the current spoken word without requiring boundary events", () => {
    expect(componentSource).toContain("const spokenWords = word.trim().split(/\\s+/).filter(Boolean)");
    expect(componentSource).toContain("activeWordIndex");
    expect(componentSource).toContain("utterance.onboundary");
    expect(componentSource).toContain("event.charIndex");
    expect(componentSource).toContain("setActiveWordIndex(0)");
    expect(componentSource).toContain("setActiveWordIndex(null)");
    expect(componentSource).toContain("aria-current");
    expect(componentSource).toContain("Speaking word ${activeWordIndex + 1} of ${spokenWords.length}");
    expect(componentSource).toContain("browser provides word timing");
  });

  it("tracks sentence-level progress for longer text and resets it safely", () => {
    expect(componentSource).toContain("word.matchAll(/[^.!?]+[.!?]+|[^.!?]+$/g)");
    expect(componentSource).toContain("activeSentenceIndex");
    expect(componentSource).toContain("sentenceIndexAtCharacter(event.charIndex)");
    expect(componentSource).toContain("Sentence playback progress");
    expect(componentSource).toContain('role="progressbar"');
    expect(componentSource).toContain("aria-valuemax={sentenceRanges.length}");
    expect(componentSource).toContain("aria-valuenow={speaking && activeSentenceIndex !== null ? activeSentenceIndex + 1 : 0}");
    expect(componentSource).toContain("setActiveSentenceIndex(0)");
    expect(componentSource).toContain("setActiveSentenceIndex(null)");
    expect(componentSource).toContain("nothing is recorded or uploaded");
  });

  it("visually highlights the active sentence while preserving the word-level cue", () => {
    expect(componentSource).toContain('aria-label="Sentences in pronunciation"');
    expect(componentSource).toContain("const isActive = speaking && activeSentenceIndex === index");
    expect(componentSource).toContain('aria-current={isActive ? "step" : undefined}');
    expect(componentSource).toContain("bg-amber-100 text-amber-950 shadow-sm ring-2 ring-amber-400");
    expect(componentSource).toContain("motion-reduce:transition-none");
    expect(componentSource).toContain("setActiveSentenceIndex(null)");
    expect(componentSource).toContain("nothing is recorded or uploaded");
  });

  it("keeps microphone recording and playback comparison local and parent-marked", () => {
    expect(practiceSource).toContain("2. Record my try");
    expect(practiceSource).toContain('id="record-my-try"');
    expect(practiceSource).toContain("Compare together");
    expect(practiceSource).toContain("Model pronunciation");
    expect(practiceSource).toContain("My recording");
    expect(practiceSource).toContain("SpeechBuddy does not score the child");
    expect(practiceSource).toContain('saveOutcome("correct")');
    expect(practiceSource).not.toContain("submitAttempt");
  });

  it("makes the AI-assisted word-match cue available only through a parent-enabled one-time comparison control", () => {
    expect(practiceSource).toContain("child.remoteSimilarityOptIn");
    expect(practiceSource).toContain("Run one-time AI word-match cue");
    expect(practiceSource).toContain("does not judge articulation accuracy or replace a trained listener");
  });

  it("labels syllable cues as parent-guided and provides a targeted retry without clinical scoring", () => {
    expect(practiceSource).toContain("Parent-guided syllable cues");
    expect(practiceSource).toContain("Try this word again");
    expect(practiceSource).toContain("remoteComparison.data.syllableCues");
    expect(practiceSource).toContain("SpeechBuddy does not score the child");
  });
});

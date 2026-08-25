import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(import.meta.dirname, "..");
const localPractice = readFileSync(resolve(root, "client/src/lib/localPractice.ts"), "utf8");
const videoModeling = readFileSync(resolve(root, "client/src/pages/VideoModeling.tsx"), "utf8");
const parentSetup = readFileSync(resolve(root, "client/src/pages/ParentPracticeSetup.tsx"), "utf8");
const localProgress = readFileSync(resolve(root, "client/src/pages/LocalPracticeProgress.tsx"), "utf8");

describe("sing-along parent review and matched-word celebration", () => {
  it("stores only explicitly parent-saved limited song-word note metadata and caps retained notes", () => {
    expect(localPractice).toContain("ParentSongWordMatchNote");
    expect(localPractice).toContain("songWordMatchNotes?: ParentSongWordMatchNote[]");
    expect(localPractice).toContain("songWordMatchNotes: Array.isArray(child.songWordMatchNotes)");
    expect(localPractice).toContain("slice(-20)");
    expect(videoModeling).toContain("Save limited note for parent review");
    expect(videoModeling).toContain("Audio was not saved.");
    expect(videoModeling).not.toContain("songWordMatchNotes: [...existing, note].slice(-20), audio");
  });

  it("provides local playback before submission and shows notes only in parent review areas", () => {
    expect(videoModeling).toContain("Play recording before AI submission");
    expect(videoModeling).toContain("localSongAudioRef.current?.play()");
    expect(parentSetup).toContain("Saved song-word notes");
    expect(parentSetup).toContain("SpeechBuddy stores up to 20 notes per local profile and never stores the song audio.");
    expect(localProgress).toContain("Saved sing-along word notes");
    expect(localProgress).toContain("audio was not saved");
  });

  it("celebrates only an expected transcription match and respects reduced-motion settings", () => {
    expect(videoModeling).toContain('data.wordMatchStatus !== "expected_word_transcribed"');
    expect(videoModeling).toContain("song-word-match-celebration");
    expect(videoModeling).toContain("The AI transcribed the expected song word!");
    expect(videoModeling).toContain("This does not rate singing quality or confirm sound accuracy.");
    expect(videoModeling).toContain("prefersReducedMotion ? false");
    expect(videoModeling).toContain("if (!prefersReducedMotion) fireConfetti()");
  });
});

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
    expect(practiceSource).toContain("<PronunciationButton word={card.word} />");
  });
});

import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { CORE_WORD_CATEGORIES, phraseText, SUPPORT_TOOLS } from "../client/src/data/communicationSupports";
import { buildTargetPathHandoff } from "../client/src/data/targetProgression";

describe("audit fix batch 2", () => {
  it("provides core-word categories and local phrase-building behavior", () => {
    expect(SUPPORT_TOOLS.some((tool) => tool.id === "communication-board")).toBe(true);
    expect(CORE_WORD_CATEGORIES.length).toBeGreaterThanOrEqual(4);
    const words = CORE_WORD_CATEGORIES[0].items.slice(0, 3);
    expect(phraseText(words)).toBe("I want more");
    expect(CORE_WORD_CATEGORIES.flatMap((category) => category.items)).not.toHaveLength(0);
  });

  it("keeps the clinician handoff parent-authored and score-free", () => {
    const note = buildTargetPathHandoff({
      target: { phoneme: "s", position: "initial", level: "words" },
      context: "Picture cards",
      observation: "Pointed to car",
      preference: "Pointing and gesture",
      date: "11/14/2026",
    });
    expect(note).toContain("parent-authored");
    expect(note).toContain("Picture cards");
    expect(note).toContain("Pointing and gesture");
    expect(note).toContain("Not an assessment");
    expect(note).not.toMatch(/score:\s*\d|diagnosis:/i);
  });

  it("exposes the board and handoff safety copy in the UI", () => {
    const communication = readFileSync(resolve(process.cwd(), "client/src/pages/CommunicationSupports.tsx"), "utf8");
    const path = readFileSync(resolve(process.cwd(), "client/src/pages/TargetSoundPath.tsx"), "utf8");
    expect(communication).toContain("Speak or point to a message");
    expect(communication).toContain("does not decide what a child should communicate");
    expect(communication).toContain("Speak message");
    expect(path).toContain("Prepare a clinician handoff");
    expect(path).toContain("Copy parent draft");
    expect(path).toContain("does not include audio, transcripts, scores, diagnosis");
  });
});

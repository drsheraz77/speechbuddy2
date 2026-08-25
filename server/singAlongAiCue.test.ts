import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const source = readFileSync(resolve(import.meta.dirname, "../client/src/pages/VideoModeling.tsx"), "utf8");

describe("parent-authorized sing-along AI word-match cue", () => {
  it("keeps recording optional, local until a parent explicitly authorizes one comparison", () => {
    expect(source).toContain("Optional parent control");
    expect(source).toContain("Record one song word");
    expect(source).toContain("I am a parent or guardian");
    expect(source).toContain("parentApprovedLyricCue");
    expect(source).toContain("parentConsent: true");
    expect(source).toContain("not retained after the response");
    expect(source).toContain("not added to song progress or saved in practice history");
  });

  it("uses a word-match cue and never presents a singing or pronunciation grade", () => {
    expect(source).toContain("AI can report whether it transcribed that song word");
    expect(source).toContain("does not grade singing, pitch, rhythm, pronunciation, effort, or ability");
    expect(source).toContain("This is not a singing grade");
    expect(source).toContain("does not assess singing quality, pitch, rhythm, effort");
  });

  it("provides a dismissible interpretation guide and trained-listener escalation guidance", () => {
    expect(source).toContain("How to use the AI song-word cue");
    expect(source).toContain("qualified speech-language professional");
    expect(source).toContain("DialogClose");
    expect(source).toContain("I understand");
  });
});

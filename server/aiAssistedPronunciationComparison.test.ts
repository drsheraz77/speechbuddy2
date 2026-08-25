import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(import.meta.dirname, "..");
const parentSetup = readFileSync(resolve(root, "client/src/pages/ParentPracticeSetup.tsx"), "utf8");
const targetPractice = readFileSync(resolve(root, "client/src/pages/TargetPractice.tsx"), "utf8");
const router = readFileSync(resolve(root, "server/routers.ts"), "utf8");

describe("parent-authorized AI-assisted pronunciation comparison", () => {
  it("requires explicit parent consent and limits the comparison to a one-time transcription word-match cue", () => {
    expect(router).toContain("parentConsent: z.literal(true)");
    expect(router).toContain("wordMatchStatus");
    expect(router).toContain("AI-assisted word-match cue");
    expect(router).toContain("not an articulation-accuracy judgment");
    expect(router).toContain("Audio and transcript are not saved by SpeechBuddy after this response");
    expect(router).not.toContain("pronunciation diagnosis");
  });

  it("explains that AI does not determine sound accuracy and provides the clinician-review handoff", () => {
    expect(parentSetup).toContain("Optional AI-assisted word-match cue");
    expect(parentSetup).toContain("cannot judge whether a sound is accurate, distorted");
    expect(parentSetup).toContain("not an articulation-accuracy judgment");
    expect(targetPractice).toContain("Run one-time AI word-match cue");
    expect(targetPractice).toContain("This does not judge articulation accuracy or replace a trained listener.");
    expect(targetPractice).toContain("Copy a clinician review note");
  });
});

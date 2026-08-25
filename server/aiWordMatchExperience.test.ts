import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const source = readFileSync(resolve(import.meta.dirname, "../client/src/pages/TargetPractice.tsx"), "utf8");

describe("AI word-match parent experience", () => {
  it("shows a reduced-motion-aware processing microphone while the one-time cue is running", () => {
    expect(source).toContain("remoteComparison.isPending");
    expect(source).toContain("AI is processing this one-time word-match cue");
    expect(source).toContain("shouldReduceMotion ? {} : { scale: [1, 1.16, 1]");
    expect(source).toContain("recording is not retained after the response");
  });

  it("keeps AI word-match history in memory for the current session only", () => {
    expect(source).toContain("aiWordMatchSession");
    expect(source).toContain("setAiWordMatchSession([])");
    expect(source).toContain("session list is temporary");
    expect(source).toContain("not saved to the practice record");
    expect(source).toContain("does not include audio");
  });

  it("provides a dismissible guide that explains cue limitations and SLP escalation", () => {
    expect(source).toContain("How to interpret the AI word-match cue");
    expect(source).toContain("<strong>not</strong> proof that the target sound was accurate or undistorted");
    expect(source).toContain("ask a qualified speech-language professional");
    expect(source).toContain("I understand");
    expect(source).toContain("DialogClose");
  });
});

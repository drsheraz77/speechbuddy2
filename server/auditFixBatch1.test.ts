import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { TARGET_PROGRESSION, isSelectedProgressionStep, progressionLabel } from "../client/src/data/targetProgression";

describe("audit fix batch 1", () => {
  it("exposes a full parent-controlled progression without automatic readiness claims", () => {
    expect(TARGET_PROGRESSION.map((step) => step.id)).toEqual([
      "establish", "syllables", "words", "phrases", "sentences", "stories", "conversation",
    ]);
    expect(TARGET_PROGRESSION.every((step) => step.href.length > 0)).toBe(true);
    const target = { phoneme: "s", position: "initial" as const, level: "words" as const };
    expect(progressionLabel(target)).toContain("/s/");
    expect(isSelectedProgressionStep(TARGET_PROGRESSION[2], target)).toBe(true);
    expect(isSelectedProgressionStep(TARGET_PROGRESSION[5], target)).toBe(false);
  });

  it("registers the progression route and visible startup recovery actions", () => {
    const app = readFileSync(resolve(process.cwd(), "client/src/App.tsx"), "utf8");
    const home = readFileSync(resolve(process.cwd(), "client/src/pages/Home.tsx"), "utf8");
    const startup = readFileSync(resolve(process.cwd(), "client/src/components/StartupState.tsx"), "utf8");
    expect(app).toContain('path="/target-sound-path"');
    expect(app).toContain("authLoading");
    expect(app).toContain("8_000");
    expect(home).toContain("<StartupState />");
    expect(startup).toContain("Try again");
    expect(startup).toContain("Open exercises");
    expect(startup).toContain("role=\"status\"");
    expect(startup).toContain("stalled");
  });

  it("keeps the progression explicitly non-diagnostic", () => {
    const page = readFileSync(resolve(process.cwd(), "client/src/pages/TargetSoundPath.tsx"), "utf8");
    expect(page).toContain("not a readiness test");
    expect(page).toContain("do not measure speech accuracy");
    expect(page).toContain("Ask an SLP");
  });
});

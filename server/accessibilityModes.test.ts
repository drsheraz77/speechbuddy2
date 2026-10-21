import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { createChildProfile } from "../client/src/lib/localPractice";

const root = resolve(import.meta.dirname, "..");
const localPracticeSource = readFileSync(resolve(root, "client/src/lib/localPractice.ts"), "utf8");
const parentSetupSource = readFileSync(resolve(root, "client/src/pages/ParentPracticeSetup.tsx"), "utf8");
const targetPracticeSource = readFileSync(resolve(root, "client/src/pages/TargetPractice.tsx"), "utf8");
const stylesSource = readFileSync(resolve(root, "client/src/index.css"), "utf8");
const dashboardSource = readFileSync(resolve(root, "client/src/pages/ProgressDashboard.tsx"), "utf8");
const localProgressSource = readFileSync(resolve(root, "client/src/pages/LocalPracticeProgress.tsx"), "utf8");

describe("parent-controlled accessibility modes", () => {
  it("persists calm and reduced-celebration preferences with local child profiles", () => {
    const profile = createChildProfile({
      firstName: "Sam", ageBand: "5-6", sessionMinutes: 10, targets: [{ phoneme: "s", position: "initial", level: "words" }], remoteSimilarityOptIn: false, calmPractice: true, reducedCelebrations: true, largeText: true, highContrast: true, simpleLanguage: true,
    });
    expect(profile.calmPractice).toBe(true);
    expect(profile.reducedCelebrations).toBe(true);
    expect(profile.largeText).toBe(true);
    expect(profile.highContrast).toBe(true);
    expect(profile.simpleLanguage).toBe(true);
    expect(localPracticeSource).toContain("calmPractice: child.calmPractice === true");
    expect(localPracticeSource).toContain("reducedCelebrations: child.reducedCelebrations === true");
  });

  it("provides accessible parent controls for calm visuals, local sound, and reduced celebration displays", () => {
    expect(parentSetupSource).toContain("Accessibility modes");
    expect(parentSetupSource).toContain("Calm practice mode");
    expect(parentSetupSource).toContain("Mute celebration sounds");
    expect(parentSetupSource).toContain("Reduce celebration displays");
    expect(parentSetupSource).toContain("saved only on this device");
    expect(parentSetupSource).toContain("saveCelebrationSoundMuted");
    expect(parentSetupSource).toContain("Large text mode");
    expect(parentSetupSource).toContain("High contrast mode");
    expect(parentSetupSource).toContain("Simple language mode");
    expect(localPracticeSource).toContain("applyAccessibilityPreferences");
    expect(dashboardSource).toContain("simpleLanguage");
    expect(dashboardSource).toContain("Practice dashboard");
    expect(localProgressSource).toContain("Practice Progress");
    expect(localProgressSource).toContain("This app does not diagnose");
  });

  it("keeps core practice available while reducing non-essential celebration motion and display", () => {
    expect(targetPracticeSource).toContain("const shouldReduceMotion = reduceMotion || calmPractice");
    expect(targetPracticeSource).toContain("newPack && !reducedCelebrations");
    expect(targetPracticeSource).toContain("!shouldReduceMotion &&");
    expect(targetPracticeSource).toContain("Calm practice mode is on. Take your time and pause whenever needed.");
    expect(targetPracticeSource).toContain("Model pronunciation");
    expect(targetPracticeSource).toContain("Record my try");
  });

  it("defines global large-text and high-contrast presentation rules", () => {
    expect(stylesSource).toContain(".a11y-large-text");
    expect(stylesSource).toContain(".a11y-high-contrast");
    expect(stylesSource).toContain("focus-visible");
  });
});

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { ADVANCED_VOCABULARY_PACKS, advancedVocabularyUnlockProgress, advancedWordsForTarget, newlyUnlockedAdvancedPack, type TargetSelection } from "../client/src/lib/localPractice";
import { CELEBRATION_SOUND_MUTED_STORAGE_KEY, readCelebrationSoundMuted, saveCelebrationSoundMuted } from "../client/src/lib/celebrationSound";

const root = resolve(import.meta.dirname, "..");
const parentSetupSource = readFileSync(resolve(root, "client/src/pages/ParentPracticeSetup.tsx"), "utf8");
const targetPracticeSource = readFileSync(resolve(root, "client/src/pages/TargetPractice.tsx"), "utf8");
const celebrationSoundSource = readFileSync(resolve(root, "client/src/lib/celebrationSound.ts"), "utf8");
const target: TargetSelection = { phoneme: "r", position: "initial", level: "words" };

describe("optional advanced vocabulary streak unlocks", () => {
  it("keeps optional packs unavailable until their local practice milestone, while core routing remains separate", () => {
    expect(advancedWordsForTarget(target, 0)).toEqual([]);
    expect(advancedWordsForTarget(target, 3)).toEqual([]);
    expect(advancedWordsForTarget(target, 7).map((entry) => entry.word)).toContain("rocket");
    expect(advancedWordsForTarget(target, 14).map((entry) => entry.word)).toContain("rainbow");
    expect(ADVANCED_VOCABULARY_PACKS.map((pack) => pack.unlockAtDays)).toEqual([3, 7, 14, 30]);
  });

  it("presents packs as optional and states that core practice remains available", () => {
    expect(parentSetupSource).toContain("Core target words are always available");
    expect(parentSetupSource).toContain("not a requirement or a measure of speech ability");
    expect(parentSetupSource).toContain("Optional advanced vocabulary");
  });

  it("calculates distance to the next optional vocabulary pack and renders an accessible progress bar", () => {
    expect(advancedVocabularyUnlockProgress(0)).toMatchObject({ progressPercent: 0, daysRemaining: 3, nextPack: { id: "curious-creatures" } });
    expect(advancedVocabularyUnlockProgress(3)).toMatchObject({ progressPercent: 43, daysRemaining: 4, nextPack: { id: "brave-builders" } });
    expect(advancedVocabularyUnlockProgress(30)).toMatchObject({ progressPercent: 100, daysRemaining: 0, nextPack: null });
    expect(parentSetupSource).toContain("Advanced vocabulary unlock progress");
    expect(parentSetupSource).toContain("of the way to the next optional list");
  });

  it("detects each optional pack only on its first local milestone crossing", () => {
    expect(newlyUnlockedAdvancedPack(2, 3)?.id).toBe("curious-creatures");
    expect(newlyUnlockedAdvancedPack(3, 3)).toBeNull();
    expect(newlyUnlockedAdvancedPack(6, 7, ["curious-creatures"])?.id).toBe("brave-builders");
    expect(newlyUnlockedAdvancedPack(6, 7, ["curious-creatures", "brave-builders"])).toBeNull();
  });

  it("renders a parent-facing celebration share action without placing child details or recordings in the share text", () => {
    expect(targetPracticeSource).toContain("Optional vocabulary ready");
    expect(targetPracticeSource).toContain("Share Achievement");
    expect(targetPracticeSource).toContain("navigator.share");
    expect(targetPracticeSource).toContain("navigator.clipboard.writeText");
    expect(targetPracticeSource).toContain("never a child’s name, recording, or score");
  });

  it("uses an optional local browser-generated chime with a persisted parent mute preference", () => {
    expect(CELEBRATION_SOUND_MUTED_STORAGE_KEY).toBe("speechbuddy_celebration_sound_muted_v1");
    expect(readCelebrationSoundMuted()).toBe(false);
    const stored = new Map<string, string>();
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (key: string) => stored.get(key) ?? null,
        setItem: (key: string, value: string) => stored.set(key, value),
      },
    });
    saveCelebrationSoundMuted(true);
    expect(readCelebrationSoundMuted()).toBe(true);
    vi.unstubAllGlobals();
    expect(celebrationSoundSource).toContain("window.AudioContext");
    expect(celebrationSoundSource).toContain("createOscillator");
    expect(celebrationSoundSource).toContain("CELEBRATION_SOUND_MUTED_STORAGE_KEY");
    expect(celebrationSoundSource).not.toMatch(/\bfetch\(/);
    expect(celebrationSoundSource).not.toContain("storagePut");
    expect(celebrationSoundSource).not.toContain("MediaRecorder");
    expect(targetPracticeSource).toContain("playGentleCelebrationSound");
    expect(targetPracticeSource).toContain("playedCelebrationPackRef");
    expect(targetPracticeSource).toContain("Celebration sound:");
    expect(targetPracticeSource).toContain("aria-pressed={!celebrationSoundMuted}");
    expect(targetPracticeSource).toContain("created on your device and is never uploaded");
  });

  it("adds subtle decorative confetti only when reduced motion or calm practice is not requested", () => {
    expect(targetPracticeSource).toContain("UNLOCK_CONFETTI");
    expect(targetPracticeSource).toContain('data-testid="advanced-unlock-confetti"');
    expect(targetPracticeSource).toContain("const shouldReduceMotion = reduceMotion || calmPractice");
    expect(targetPracticeSource).toContain("!shouldReduceMotion &&");
    expect(targetPracticeSource).toContain("pointer-events-none");
    expect(targetPracticeSource).toContain("aria-hidden=\"true\"");
    expect(targetPracticeSource).toContain("opacity: [0, 0.8, 0]");
    expect(targetPracticeSource).toContain("Core target words were available all along");
    expect(targetPracticeSource).toContain("never a child’s name, recording, or score");
  });

  it("keeps the parent share action open in an accessible dialog until a parent closes it", () => {
    expect(targetPracticeSource).toContain('aria-label="Share this parent achievement"');
    expect(targetPracticeSource).toContain("navigator.share");
    expect(targetPracticeSource).toContain("navigator.clipboard.writeText");
    expect(targetPracticeSource).toContain("<Dialog open={Boolean(unlockCelebration)}");
    expect(targetPracticeSource).toContain("<DialogContent showCloseButton");
    expect(targetPracticeSource).toContain("<DialogClose asChild>");
    expect(targetPracticeSource).toContain("onOpenChange={(open) => { if (!open) closeUnlockCelebration(); }}");
    expect(targetPracticeSource).not.toContain("UNLOCK_POPUP_AUTO_DISMISS_MS");
    expect(targetPracticeSource).not.toContain("This popup fades away after the confetti settles.");
    expect(targetPracticeSource).toContain("Take your time to celebrate or share.");
    expect(targetPracticeSource).toContain("never a child’s name, recording, or score");
  });

  it("offers accessible X/Twitter and Facebook shortcuts using the same privacy-safe milestone text", () => {
    expect(targetPracticeSource).toContain("shareUnlockToPlatform");
    expect(targetPracticeSource).toContain("https://twitter.com/intent/tweet");
    expect(targetPracticeSource).toContain("https://www.facebook.com/sharer/sharer.php");
    expect(targetPracticeSource).toContain("encodeURIComponent(text)");
    expect(targetPracticeSource).toContain('aria-label="Share this parent achievement on X or Twitter"');
    expect(targetPracticeSource).toContain('aria-label="Share this parent achievement on Facebook"');
    expect(targetPracticeSource).toContain("noopener,noreferrer");
    expect(targetPracticeSource).toContain("never a child’s name, recording, or score");
    expect(targetPracticeSource).toContain("local practice days");
  });
});

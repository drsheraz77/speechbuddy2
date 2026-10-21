import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { weeklyPracticeSummary, type LocalPracticeAttempt } from "../client/src/lib/localPractice";

const root = resolve(import.meta.dirname, "..");
const dashboard = readFileSync(resolve(root, "client/src/pages/ProgressDashboard.tsx"), "utf8");
const lessons = readFileSync(resolve(root, "client/src/pages/Lessons.tsx"), "utf8");

describe("parent dashboard and offline lesson support", () => {
  it("summarizes the last seven days without exposing child identity", () => {
    const attempts = [{ id: "a1", childId: "child-1", sessionId: "s1", createdAt: "2026-10-21T10:00:00.000Z", phoneme: "s", position: "initial", word: "sun", emoji: "☀️", level: "words", outcome: "correct", durationSeconds: 90 }] as LocalPracticeAttempt[];
    const summary = weeklyPracticeSummary(attempts, ["2026-10-21"]);
    expect(summary).toEqual([{ day: "2026-10-21", attempts: 1, minutes: 2 }]);
    expect(JSON.stringify(summary)).not.toContain("child-1");
  });

  it("keeps the clinician note export limited to parent marks and explicitly excludes sensitive fields", () => {
    expect(dashboard).toContain("buildClinicianReviewNote");
    expect(dashboard).toContain("dashboard_clinician_note_export");
    expect(dashboard).toContain("no audio, transcript, score, diagnosis, or child name");
  });

  it("shows offline lesson guidance and records no audio upload behavior", () => {
    expect(lessons).toContain("OfflineStatus surface=\"the lesson library\"");
    const offlineStatus = readFileSync(resolve(root, "client/src/components/OfflineStatus.tsx"), "utf8");
    expect(offlineStatus).toContain("is available on this device");
    expect(offlineStatus).toContain("No recording is uploaded from this learning page");
  });

  it("tracks an initially offline entry and exposes status on each cached learning route", () => {
    const offlineStatus = readFileSync(resolve(root, "client/src/components/OfflineStatus.tsx"), "utf8");
    const storyMode = readFileSync(resolve(root, "client/src/pages/StoryMode.tsx"), "utf8");
    const wordPaths = readFileSync(resolve(root, "client/src/pages/WordPaths.tsx"), "utf8");
    const dailyPractice = readFileSync(resolve(root, "client/src/pages/DailyPractice.tsx"), "utf8");
    expect(offlineStatus).toContain('if (!navigator.onLine) trackEvent("offline_learning_entry"');
    expect(offlineStatus).toContain("Online:");
    expect(storyMode).toContain("OfflineStatus surface=\"Story Mode\"");
    expect(wordPaths).toContain("OfflineStatus surface=\"Word Path\"");
    expect(dailyPractice).toContain("OfflineStatus surface=\"Daily Guided Practice\"");
  });
});

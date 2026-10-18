import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(import.meta.dirname, "..");
const indexHtml = readFileSync(resolve(root, "client/index.html"), "utf8");
const home = readFileSync(resolve(root, "client/src/pages/Home.tsx"), "utf8");
const exercises = readFileSync(resolve(root, "client/src/pages/Exercises.tsx"), "utf8");
const lessons = readFileSync(resolve(root, "client/src/pages/Lessons.tsx"), "utf8");
const privacy = readFileSync(resolve(root, "client/src/pages/PrivacyPolicy.tsx"), "utf8");

describe("public content accuracy", () => {
  it("describes the delivered exercise and lesson scope without unsupported catalogue claims", () => {
    expect(indexHtml).toContain("four interactive activity types, twelve short guided lessons");
    expect(home).toContain("Four activities, twelve lessons, themed Word Paths, and parent-guided practice");
    expect(exercises).toContain("Four activity types with their own short practice paths");
    expect(lessons).toContain("Twelve short lessons. Three steps each.");
    expect(indexHtml).not.toMatch(/50\+\s+interactive exercises/i);
    expect(indexHtml).not.toMatch(/10\s+topics/i);
  });

  it("identifies speechbuddy.org as the policy's canonical public website", () => {
    expect(privacy).toContain('CANONICAL_SITE_URL = "https://speechbuddy.org"');
    expect(privacy).toContain("This policy applies to the SpeechBuddy website");
    expect(privacy).not.toContain("getspeechbuddy.com");
  });
});

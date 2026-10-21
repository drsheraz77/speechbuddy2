import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(import.meta.dirname, "..");
const app = readFileSync(resolve(root, "client/src/App.tsx"), "utf8");
const navigation = readFileSync(resolve(root, "client/src/components/PriorityNavigation.tsx"), "utf8");
const about = readFileSync(resolve(root, "client/src/pages/AboutUs.tsx"), "utf8");
const disclaimer = readFileSync(resolve(root, "client/src/pages/AiDisclaimer.tsx"), "utf8");

describe("About Us and AI Disclaimer pages", () => {
  it("registers and exposes both public routes in Parent & Help", () => {
    expect(app).toContain('<Route path="/about" component={AboutUs} />');
    expect(app).toContain('<Route path="/ai-disclaimer" component={AiDisclaimer} />');
    expect(navigation).toContain('href: "/about"');
    expect(navigation).toContain('href: "/ai-disclaimer"');
  });

  it("explains SpeechBuddy without overstating clinical scope", () => {
    expect(about).toContain("parent-guided practice app");
    expect(about).toContain("does not replace assessment");
    expect(about).toContain("AI Disclaimer");
  });

  it("sets explicit AI, consent, privacy, and professional-support boundaries", () => {
    expect(disclaimer).toContain("parent-authorized transcription comparison");
    expect(disclaimer).toContain("not a clinical AI system");
    expect(disclaimer).toContain("does not measure pronunciation");
    expect(disclaimer).toContain("does not retain the recording or transcript");
    expect(disclaimer).toContain("qualified speech-language professional");
    expect(disclaimer).toContain("not a diagnosis");
    expect(disclaimer).not.toMatch(/diagnostic score|diagnostic result/i);
  });
});

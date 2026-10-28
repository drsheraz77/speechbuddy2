import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(import.meta.dirname, "..");
const historySource = readFileSync(resolve(root, "client/src/pages/LocalPracticeProgress.tsx"), "utf8");

describe("local pronunciation progress history", () => {
  it("renders local parent marks without automated score trends", () => {
    expect(historySource).toContain("Pronunciation practice history");
    expect(historySource).toContain("Recent local parent marks only.");
    expect(historySource).not.toContain("similarityTrendData");
    expect(historySource).not.toContain("Optional comparison cues over time");
    expect(historySource).toContain("Parent mark:");
  });

  it("does not render retained child audio or automated scores", () => {
    expect(historySource).not.toContain("similarityCue");
    expect(historySource).not.toContain("practice cue");
    expect(historySource).not.toContain("audioBase64");
    expect(historySource).toContain("Saved sing-along word notes");
    expect(historySource).toContain("audio was not saved");
  });
});

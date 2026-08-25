import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(import.meta.dirname, "..");
const historySource = readFileSync(resolve(root, "client/src/pages/LocalPracticeProgress.tsx"), "utf8");

describe("local pronunciation progress history", () => {
  it("renders separate parent marks and optional limited practice cues over time", () => {
    expect(historySource).toContain("Pronunciation practice history");
    expect(historySource).toContain("Optional comparison cues over time");
    expect(historySource).toContain("similarityTrendData");
    expect(historySource).toContain("Parent mark:");
  });

  it("labels optional cues as non-diagnostic and does not render retained child audio", () => {
    expect(historySource).toContain("not a clinical pronunciation score");
    expect(historySource).toContain("limited practice cue");
    expect(historySource).not.toContain("audioBase64");
    expect(historySource).toContain("Saved sing-along word notes");
    expect(historySource).toContain("audio was not saved");
  });
});

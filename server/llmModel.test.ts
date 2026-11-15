import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("LLM model configuration", () => {
  it("uses the current non-preview Gemini Flash model", () => {
    const source = readFileSync(resolve(import.meta.dirname, "_core/llm.ts"), "utf8");
    expect(source).toContain('model: "gemini-3.8-flash"');
    expect(source).not.toContain('model: "gemini-2.5-flash"');
  });
});

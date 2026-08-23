import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const errorBoundarySource = readFileSync(resolve(import.meta.dirname, "../client/src/components/ErrorBoundary.tsx"), "utf8");

describe("global error recovery", () => {
  it("shows a safe parent-friendly recovery path without exposing stack traces", () => {
    expect(errorBoundarySource).toContain("Let’s get back to SpeechBuddy");
    expect(errorBoundarySource).toContain("Try again");
    expect(errorBoundarySource).toContain("Return home");
    expect(errorBoundarySource).toContain('role="alert"');
    expect(errorBoundarySource).toContain('aria-live="assertive"');
    expect(errorBoundarySource).not.toContain("error?.stack");
    expect(errorBoundarySource).not.toContain("<pre");
  });
});

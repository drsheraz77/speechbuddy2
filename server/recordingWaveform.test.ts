import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(import.meta.dirname, "..");
const recorderSource = readFileSync(resolve(root, "client/src/components/VoiceRecorder.tsx"), "utf8");

describe("local recording waveform feedback", () => {
  it("shows live waveform feedback only while the local recorder is active", () => {
    expect(recorderSource).toContain('state === "recording" &&');
    expect(recorderSource).toContain("Live microphone waveform");
    expect(recorderSource).toContain("Live sound activity — this does not score speech.");
  });

  it("uses microphone analyser data locally and respects reduced-motion preferences", () => {
    expect(recorderSource).toContain("createMediaStreamSource(stream)");
    expect(recorderSource).toContain("getByteFrequencyData(dataArray)");
    expect(recorderSource).toContain("useReducedMotion");
    expect(recorderSource).toContain("prefersReducedMotion ? Array(12).fill(18) : newBars");
  });

  it("does not introduce a network upload path for the waveform", () => {
    expect(recorderSource).not.toContain("fetch(");
    expect(recorderSource).not.toContain("storagePut(");
  });
});

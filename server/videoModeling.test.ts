import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const source = readFileSync(resolve(import.meta.dirname, "../client/src/pages/VideoModeling.tsx"), "utf8");

describe("video-modeling completion flow", () => {
  it("uses the active song when a trusted YouTube end event completes a viewing", () => {
    expect(source).toContain("completedVideoIdRef.current === activeVideo.id");
    expect(source).toContain("completedVideoIdRef.current = activeVideo.id");
    expect(source).toContain("}, [activeIdx, activeVideo.id]);");
    expect(source).toContain('e.origin !== "https://www.youtube-nocookie.com"');
    expect(source).toContain('e.origin !== "https://www.youtube.com"');
    expect(source).toContain("}, [handleVideoEnd]);");
  });

  it("resets completion protection when a new playlist item is selected and keeps a manual completion path", () => {
    expect(source).toContain("completedVideoIdRef.current = null;");
    expect(source).toContain("onClick={handleVideoEnd}");
    expect(source).toContain("I sang along! I'm done!");
    expect(source).toContain("Watch Again");
    expect(source).toContain("Next Song");
  });
});

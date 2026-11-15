import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const banner = readFileSync(resolve(root, "client/src/components/AppDownloadBanner.tsx"), "utf8");
const home = readFileSync(resolve(root, "client/src/pages/Home.tsx"), "utf8");

describe("Android download and update notice", () => {
  it("links to the official package listing and exposes the current release", () => {
    expect(banner).toContain("com.driris.babblybloom");
    expect(banner).toContain('version: "1.6.0"');
    expect(banner).toContain("versionCode: 8");
    expect(banner).toContain("Get the Android app on Google Play");
  });

  it("uses a dismissible, local-only release notice without claiming device inspection", () => {
    expect(banner).toContain("speechbuddy_android_release_seen_v1");
    expect(banner).toContain("New Android release available");
    expect(banner).toContain("The website cannot read the version installed on your device.");
    expect(banner).toContain("Not now");
  });

  it("includes a recognizable branded icon and a reduced-motion-safe slide-in class", () => {
    expect(banner).toContain('aria-label="SpeechBuddy app icon"');
    expect(banner).toContain("app-update-slide-in");
    expect(readFileSync(resolve(root, "client/src/index.css"), "utf8")).toContain("prefers-reduced-motion: reduce");
  });

  it("places the download panel on the homepage", () => {
    expect(home).toContain('import AppDownloadBanner from "@/components/AppDownloadBanner";');
    expect(home).toContain("<AppDownloadBanner />");
  });
});

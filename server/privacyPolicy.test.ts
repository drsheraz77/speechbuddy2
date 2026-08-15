import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import PrivacyPolicy from "../client/src/pages/PrivacyPolicy";
import React from "react";

vi.mock("wouter", async () => {
  const ReactModule = await import("react");
  return {
    Link: ({ href, children }: { href: string; children: React.ReactNode }) =>
      ReactModule.createElement("a", { href }, children),
  };
});

describe("PrivacyPolicy", () => {
  it("renders the required child-data and deletion disclosures", () => {
    const html = renderToStaticMarkup(React.createElement(PrivacyPolicy));

    expect(html).toContain("Privacy Policy");
    expect(html).toContain("Voice recordings, transcription, and feedback");
    expect(html).toContain("Children’s privacy and parental involvement");
    expect(html).toContain("Privacy contact required before public app release");
  });

  it("registers the public privacy route", () => {
    const appSource = readFileSync(resolve(process.cwd(), "client/src/App.tsx"), "utf8");

    expect(appSource).toContain('path="/privacy"');
    expect(appSource).toContain("component={PrivacyPolicy}");
  });
});

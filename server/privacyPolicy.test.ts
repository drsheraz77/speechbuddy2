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
    expect(html).toContain("Local child practice recordings and parent marks");
    expect(html).toContain("does not upload recordings for automated speech recognition");
    expect(html).toContain("auto-delete after 7 days");
    expect(html).toContain("Children’s privacy and parental involvement");
    expect(html).toContain("Account and data deletion requests");
    expect(html).toContain("Privacy at a glance");
    expect(html).toContain("Practice stays local");
    expect(html).toContain("Remote comparison is a parent choice");
    expect(html).toContain("driris@gmail.com");
  });

  it("registers the public privacy route", () => {
    const appSource = readFileSync(resolve(process.cwd(), "client/src/App.tsx"), "utf8");

    expect(appSource).toContain('path="/privacy"');
    expect(appSource).toContain("component={PrivacyPolicy}");
  });

  it("uses the configured public privacy contact address", () => {
    const policySource = readFileSync(resolve(process.cwd(), "client/src/pages/PrivacyPolicy.tsx"), "utf8");

    expect(process.env.VITE_PRIVACY_CONTACT_EMAIL).toMatch(/^[^\s@]+@[^\s@]+\.[^\s@]+$/);
    expect(policySource).toContain("VITE_PRIVACY_CONTACT_EMAIL");
    expect(policySource).toContain("mailto:${PRIVACY_CONTACT_EMAIL}");
  });

  it("uses stacked disclosure cards on small screens while retaining the detailed desktop table", () => {
    const policySource = readFileSync(resolve(process.cwd(), "client/src/pages/PrivacyPolicy.tsx"), "utf8");

    expect(policySource).toContain('data-testid="privacy-collection-cards"');
    expect(policySource).toContain("md:hidden");
    expect(policySource).toContain("hidden overflow-x-auto");
    expect(policySource).toContain("On a phone, each disclosure below is presented as a separate card");
    expect(policySource).toContain("Why we use it");
    expect(policySource).toContain("When it is collected");
  });
});

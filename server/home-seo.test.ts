import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const indexHtml = readFileSync(resolve(root, "client/index.html"), "utf8");
const homePage = readFileSync(resolve(root, "client/src/pages/Home.tsx"), "utf8");

function attributeContent(name: string): string {
  const expression = new RegExp(`<meta\\s+name="${name}"\\s+content="([^"]+)"`, "i");
  const match = indexHtml.match(expression);
  return match?.[1] ?? "";
}

describe("homepage SEO requirements", () => {
  it("keeps static meta tags within the requested strict limits", () => {
    const title = indexHtml.match(/<title>([^<]+)<\/title>/i)?.[1] ?? "";
    const description = attributeContent("description");
    const keywords = attributeContent("keywords").split(",").map((keyword) => keyword.trim()).filter(Boolean);

    expect(title.length).toBeGreaterThanOrEqual(30);
    expect(title.length).toBeLessThanOrEqual(60);
    expect(description.length).toBeGreaterThanOrEqual(50);
    expect(description.length).toBeLessThanOrEqual(160);
    expect(keywords).toHaveLength(4);
    expect(indexHtml).toContain('<link rel="canonical" href="https://speechbuddy.org/" />');
  });

  it("sets the homepage document title and descriptive H2 within the requested limit", () => {
    const h2 = "Four activities, twelve lessons, themed Word Paths, and parent-guided practice";

    expect(homePage).toContain(`document.title = HOME_DOCUMENT_TITLE`);
    expect(homePage).toContain(h2);
    expect(h2.length).toBeLessThanOrEqual(80);
  });

  it("keeps homepage images labelled and the mascot text alternative available to assistive technology", () => {
    const imageElements = homePage.match(/<(?:motion\.)?img\b[^>]*>/g) ?? [];

    expect(imageElements.every((element) => /\balt=/.test(element))).toBe(true);
    expect(homePage).toContain('aria-label="SpeechBuddy\'s friendly owl mascot"');
  });
});

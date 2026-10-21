import { describe, expect, it } from "vitest";
import { GROUPS } from "../client/src/components/PriorityNavigation";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const navigationSource = readFileSync(resolve(root, "client/src/components/PriorityNavigation.tsx"), "utf8");
const homeSource = readFileSync(resolve(root, "client/src/pages/Home.tsx"), "utf8");

 describe("priority navigation", () => {
  it("uses five logical priority groups in child-first order", () => {
    expect(GROUPS.map((group) => group.label)).toEqual(["Start", "Practice", "Learn", "Progress", "Parent & Help"]);
    expect(GROUPS[0]?.items[0]?.href).toBe("/voice");
    expect(GROUPS[1]?.items.some((item) => item.href === "/exercises")).toBe(true);
    expect(GROUPS[2]?.items.some((item) => item.href === "/lessons")).toBe(true);
    expect(GROUPS[3]?.items.some((item) => item.href === "/dashboard")).toBe(true);
    expect(GROUPS[4]?.items.some((item) => item.href === "/parent-practice")).toBe(true);
  });

  it("renders accessible expandable groups and keeps every existing destination", () => {
    expect(navigationSource).toContain('aria-label="Main navigation"');
    expect(navigationSource).toContain("<details");
    expect(navigationSource).toContain("<summary");
    expect(homeSource).toContain("<PriorityNavigation />");
    const hrefs = GROUPS.flatMap((group) => group.items.map((item) => item.href));
    for (const href of ["/voice", "/daily-practice", "/exercises", "/practice", "/video-modeling", "/lessons", "/stories", "/word-paths", "/dashboard", "/progress", "/practice-progress", "/parent-practice", "/when-to-seek-help", "/privacy"]) {
      expect(hrefs).toContain(href);
    }
  });
});

import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { COMMUNICATION_LEVELS, INTEREST_PACKS, SUPPORT_TOOLS, communicationProgressKey, communicationSelectionKey, nextCommunicationLevel, levelText } from "../client/src/data/communicationSupports";

const root = resolve(import.meta.dirname, "..");
const page = readFileSync(resolve(root, "client/src/pages/CommunicationSupports.tsx"), "utf8");
const app = readFileSync(resolve(root, "client/src/App.tsx"), "utf8");
const nav = readFileSync(resolve(root, "client/src/components/PriorityNavigation.tsx"), "utf8");

describe("visual communication supports and interest packs", () => {
  it("contains all requested support tools and seven interest packs", () => {
    expect(SUPPORT_TOOLS.map((tool) => tool.id)).toEqual(["communication-board", "picture-cards", "visual-schedule", "first-then", "choice-board", "gesture-prompts"]);
    expect(INTEREST_PACKS).toHaveLength(7);
    expect(INTEREST_PACKS.map((pack) => pack.id)).toEqual(["vehicles", "animals", "food", "family", "playground", "bedtime", "school"]);
    expect(INTEREST_PACKS.every((pack) => pack.cards.length >= 4)).toBe(true);
  });

  it("keeps progression parent-controlled and non-diagnostic", () => {
    expect(COMMUNICATION_LEVELS.map((level) => level.id)).toEqual(["single-words", "two-word-phrases", "short-sentences", "conversation-story"]);
    expect(nextCommunicationLevel("single-words")).toBe("two-word-phrases");
    expect(nextCommunicationLevel("conversation-story")).toBeNull();
    expect(levelText(INTEREST_PACKS[0].cards[0], "single-words")).toBe("car");
    expect(levelText(INTEREST_PACKS[0].cards[0], "two-word-phrases")).toContain("please");
    expect(page).toContain("Parents decide which level feels useful today");
    expect(page).toContain("does not judge ability");
    expect(page).not.toContain("accuracy score");
    expect(page).not.toContain("diagnose");
  });

  it("uses child-aware local completion keys and registers the page", () => {
    expect(communicationProgressKey("child-1", "animals", "single-words", "cat")).toBe("speechbuddy_communication:child-1:animals:single-words:cat");
    expect(communicationSelectionKey("child-1")).toBe("speechbuddy_communication_selection:child-1");
    expect(app).toContain('path="/communication-supports"');
    expect(nav).toContain("Communication Supports");
  });
});

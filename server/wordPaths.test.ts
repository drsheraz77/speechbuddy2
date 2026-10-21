import { describe, expect, it } from "vitest";
import { THEMED_CONTENT_PACKS, WORD_PATH_LEVELS, levelText, nextWordPathLevel, wordPathCompletionKey } from "../client/src/data/wordPaths";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("Word-to-sentence progression", () => {
  it("provides themed packs with complete word, phrase, and sentence content", () => {
    expect(THEMED_CONTENT_PACKS.length).toBeGreaterThanOrEqual(3);
    expect(THEMED_CONTENT_PACKS.every((pack) => pack.items.length >= 4)).toBe(true);
    expect(THEMED_CONTENT_PACKS.flatMap((pack) => pack.items).every((item) => item.word && item.phrase && item.sentence)).toBe(true);
  });

  it("keeps progression in word, phrase, sentence order", () => {
    expect(WORD_PATH_LEVELS.map((item) => item.id)).toEqual(["words", "phrases", "sentences"]);
    expect(nextWordPathLevel("words")).toBe("phrases");
    expect(nextWordPathLevel("phrases")).toBe("sentences");
    expect(nextWordPathLevel("sentences")).toBeNull();
    const item = THEMED_CONTENT_PACKS[0]!.items[0]!;
    expect(levelText(item, "words")).toBe(item.word);
    expect(levelText(item, "phrases")).toBe(item.phrase);
    expect(levelText(item, "sentences")).toBe(item.sentence);
  });

  it("uses stable local completion keys", () => {
    expect(wordPathCompletionKey("animal-adventures", "phrases", "animal-cat")).toBe("animal-adventures:phrases:animal-cat");
  });

  it("registers and links the Word Path page", () => {
    const app = readFileSync(resolve(process.cwd(), "client/src/App.tsx"), "utf8");
    const home = readFileSync(resolve(process.cwd(), "client/src/pages/Home.tsx"), "utf8");
    const navigation = readFileSync(resolve(process.cwd(), "client/src/components/PriorityNavigation.tsx"), "utf8");
    const lessons = readFileSync(resolve(process.cwd(), "client/src/pages/Lessons.tsx"), "utf8");
    expect(app).toContain('<Route path="/word-paths" component={WordPaths} />');
    expect(home).toContain("PriorityNavigation");
    expect(navigation).toContain('href: "/word-paths"');
    expect(lessons).toContain('href="/word-paths"');
  });

  it("provides an explicit repeat action separate from listening and completion", () => {
    const page = readFileSync(resolve(process.cwd(), "client/src/pages/WordPaths.tsx"), "utf8");
    expect(page).toContain("I repeated it");
    expect(page).toContain("word_path_item_repeated");
    expect(page).toContain("Mark practice complete");
  });
});

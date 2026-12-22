import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const app = read("App.tsx");
const config = JSON.parse(read("app.json")).expo;
const data = JSON.parse(read("src/exercises.json"));

test("is version 1.7.0 / code 9 of the same app", () => {
  assert.equal(config.version, "1.7.0");
  assert.equal(config.android.versionCode, 9);
  assert.equal(config.android.package, "com.driris.babblybloom");
});

test("has every icon file the build needs", () => {
  const icon = config.android.adaptiveIcon;
  for (const file of [config.icon, icon.foregroundImage, icon.backgroundImage, icon.monochromeImage]) assert.ok(existsSync(new URL(`../${file}`, import.meta.url)), file);
});

test("every rhyme round has right answers that are not also wrong answers", () => {
  for (const r of data.rhymes) {
    assert.ok(r.answers.length >= 1 && r.others.length >= 1, r.word);
    const words = [r.word, ...r.answers, ...r.others].map((w) => w.toLowerCase());
    assert.equal(new Set(words).size, words.length, r.word);
  }
});

test("exercises are not repeated and are complete", () => {
  const unique = (list) => assert.equal(new Set(list).size, list.length);
  unique(data.pictures.map((p) => p.word));
  unique(data.pictures.map((p) => p.emoji));
  unique(data.sentences.map((p) => p.text.toLowerCase()));
  unique(data.twisters.map((p) => p.text.toLowerCase()));
  unique(data.rhymes.map((r) => [r.word, ...[...r.answers].sort()].join("|")));
  for (const p of [...data.sentences, ...data.twisters]) assert.ok(["Easy", "Medium", "Hard"].includes(p.level) && p.text && p.emoji);
  for (const p of data.pictures) assert.ok(p.hint && p.category && p.emoji);
});

test("a clue never gives away the answer", () => {
  for (const p of data.pictures) assert.ok(!new RegExp(`\\b${p.word}\\b`, "i").test(p.hint), p.word);
});

test("voice cards have no repeats", () => {
  const words = [...app.slice(app.indexOf("const WORDS"), app.indexOf("const SOUND_MATCHES")).matchAll(/word: "(\w+)"/g)].map((m) => m[1]);
  assert.equal(words.length, 24);
  assert.equal(new Set(words).size, 24);
});

test("has no ads, analytics or web view", () => {
  assert.doesNotMatch(app + read("package.json"), /admob|analytics|webview|stripe-react/i);
});

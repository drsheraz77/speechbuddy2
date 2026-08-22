import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const sourcePath = "/home/ubuntu/phoneme_wordbank.json";
const outputPath = path.join(here, "../client/src/data/target-sound-word-bank.json");
const source = JSON.parse(fs.readFileSync(sourcePath, "utf8"));

const bank = source.results.map(({ input, output }) => {
  // Correct a known malformed field token from source compilation before parsing.
  const raw = output.entries_json.replaceAll('"level":=', '"level":');
  const parsed = JSON.parse(raw);
  const positions = ["initial", "medial", "final"].reduce((result, position) => {
    const seen = new Set();
    result[position] = (parsed[position] ?? [])
      .filter((entry) => entry.word && entry.emoji && !seen.has(entry.word) && seen.add(entry.word))
      .map(({ word, emoji }) => ({ word, emoji }));
    return result;
  }, {});
  return {
    phoneme: input,
    positions,
    unavailable: parsed.unavailable ?? {},
  };
});

fs.writeFileSync(outputPath, `${JSON.stringify(bank, null, 2)}\n`);
console.log(`Wrote ${bank.length} target sound entries to ${outputPath}`);

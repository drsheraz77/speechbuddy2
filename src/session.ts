import data from "./exercises.json";

export type Level = "Easy" | "Medium" | "Hard";
export type Rhyme = { word: string; emoji: string; answers: string[]; others: string[] };
export type Picture = { word: string; emoji: string; category: string; hint: string };
export type Phrase = { text: string; emoji: string; level: Level; tip: string };
export type DoneKey = "rhymes" | "pictures" | "sentences" | "twisters";
export type Done = Record<DoneKey, string[]>;

export const RHYME_ROUNDS = data.rhymes as Rhyme[];
export const PICTURE_CARDS = data.pictures as Picture[];
export const SENTENCES = data.sentences as Phrase[];
export const TWISTERS = data.twisters as Phrase[];
export const TOTAL_ITEMS = RHYME_ROUNDS.length + PICTURE_CARDS.length + SENTENCES.length + TWISTERS.length;

export const SESSION_SIZE = 5;
export const EMPTY_DONE: Done = { rhymes: [], pictures: [], sentences: [], twisters: [] };

export const rhymeId = (item: Rhyme) => `${item.word}|${[...item.answers].sort().join("|")}`;
export const pictureId = (item: Picture) => item.word;
export const phraseId = (item: Phrase) => item.text;

export function shuffle<T>(items: readonly T[]): T[] {
  const next = [...items];
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}

/** Five items: ones the child has not finished come first, then favourites to repeat. */
export function nextSession<T>(items: readonly T[], id: (item: T) => string, done: readonly string[]): T[] {
  const finished = new Set(done);
  const fresh = shuffle(items.filter((item) => !finished.has(id(item))));
  const repeats = shuffle(items.filter((item) => finished.has(id(item))));
  return [...fresh, ...repeats].slice(0, SESSION_SIZE);
}

/** The right word plus two pictures from other groups, so only one choice can fit. */
export function pictureChoices(card: Picture): string[] {
  const others = shuffle(PICTURE_CARDS.filter((item) => item.category !== card.category)).slice(0, 2);
  return shuffle([card.word, ...others.map((item) => item.word)]);
}

/** Keeps only valid saved values, so an old or damaged save can never crash the app. */
export function readDone(stored: string | null): Done {
  try {
    const parsed = JSON.parse(stored ?? "{}") as Partial<Record<DoneKey, unknown>> | null;
    const list = (key: DoneKey) => (Array.isArray(parsed?.[key]) ? (parsed[key] as unknown[]).filter((value): value is string => typeof value === "string") : []);
    return { rhymes: list("rhymes"), pictures: list("pictures"), sentences: list("sentences"), twisters: list("twisters") };
  } catch {
    return EMPTY_DONE;
  }
}

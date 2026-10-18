export type WordPathLevel = "words" | "phrases" | "sentences";

export type WordPathItem = {
  id: string;
  word: string;
  emoji: string;
  phrase: string;
  sentence: string;
  hint: string;
};

export type ThemedContentPack = {
  id: string;
  title: string;
  subtitle: string;
  emoji: string;
  color: string;
  items: WordPathItem[];
};

export const WORD_PATH_LEVELS: Array<{ id: WordPathLevel; label: string; description: string }> = [
  { id: "words", label: "Words", description: "Name one picture at a time." },
  { id: "phrases", label: "Phrases", description: "Join the word with a few more words." },
  { id: "sentences", label: "Sentences", description: "Use the word in a complete idea." },
];

export const THEMED_CONTENT_PACKS: ThemedContentPack[] = [
  {
    id: "animal-adventures",
    title: "Animal Adventures",
    subtitle: "Friendly animals to name, describe, and talk about.",
    emoji: "🐾",
    color: "from-emerald-400 to-teal-600",
    items: [
      { id: "animal-cat", word: "cat", emoji: "🐱", phrase: "a soft cat", sentence: "I see a soft cat.", hint: "Stretch the first sound in cat." },
      { id: "animal-dog", word: "dog", emoji: "🐶", phrase: "a happy dog", sentence: "The happy dog can run.", hint: "Tap the word dog twice." },
      { id: "animal-bird", word: "bird", emoji: "🐦", phrase: "a blue bird", sentence: "The blue bird can fly.", hint: "Listen for the /b/ sound." },
      { id: "animal-fish", word: "fish", emoji: "🐟", phrase: "a little fish", sentence: "The little fish swims.", hint: "Keep the /f/ sound flowing." },
    ],
  },
  {
    id: "snack-time",
    title: "Snack Time",
    subtitle: "Everyday food words for playful requests and sentences.",
    emoji: "🍎",
    color: "from-rose-400 to-orange-500",
    items: [
      { id: "food-apple", word: "apple", emoji: "🍎", phrase: "a red apple", sentence: "I want a red apple.", hint: "Say red before apple." },
      { id: "food-banana", word: "banana", emoji: "🍌", phrase: "a yellow banana", sentence: "The banana is yellow.", hint: "Clap the three parts of banana." },
      { id: "food-pizza", word: "pizza", emoji: "🍕", phrase: "hot pizza", sentence: "I like hot pizza.", hint: "Make the /p/ sound gently." },
      { id: "food-cup", word: "blue cup", emoji: "🥤", phrase: "a blue cup", sentence: "Please pass the blue cup.", hint: "Pause after please." },
    ],
  },
  {
    id: "outdoor-explorers",
    title: "Outdoor Explorers",
    subtitle: "Nature and playground words for describing the world.",
    emoji: "🌈",
    color: "from-sky-400 to-indigo-600",
    items: [
      { id: "outdoor-tree", word: "tree", emoji: "🌳", phrase: "a tall tree", sentence: "The tall tree has green leaves.", hint: "Start tall with a clear /t/." },
      { id: "outdoor-ball", word: "ball", emoji: "⚽", phrase: "a big ball", sentence: "I can throw the big ball.", hint: "Press your lips for /b/." },
      { id: "outdoor-sun", word: "sun", emoji: "☀️", phrase: "bright sun", sentence: "The bright sun is warm.", hint: "Let the /s/ sound flow." },
      { id: "outdoor-slide", word: "slide", emoji: "🛝", phrase: "the red slide", sentence: "I go down the red slide.", hint: "Say slide slowly at first." },
    ],
  },
];

export function levelText(item: WordPathItem, level: WordPathLevel) {
  if (level === "words") return item.word;
  if (level === "phrases") return item.phrase;
  return item.sentence;
}

export function wordPathCompletionKey(packId: string, level: WordPathLevel, itemId: string) {
  return `${packId}:${level}:${itemId}`;
}

export function nextWordPathLevel(level: WordPathLevel): WordPathLevel | null {
  if (level === "words") return "phrases";
  if (level === "phrases") return "sentences";
  return null;
}

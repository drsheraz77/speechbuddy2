export type SupportToolId = "picture-cards" | "visual-schedule" | "first-then" | "choice-board" | "gesture-prompts" | "communication-board";

export type PictureCard = { id: string; label: string; emoji: string; prompt: string };
export type InterestPack = { id: string; title: string; emoji: string; description: string; cards: PictureCard[] };
export type CommunicationLevel = "single-words" | "two-word-phrases" | "short-sentences" | "conversation-story";

export const SUPPORT_TOOLS: Array<{ id: SupportToolId; title: string; emoji: string; description: string }> = [
  { id: "communication-board", title: "Communication board", emoji: "🗣️", description: "Build a message with core words and voice output." },
  { id: "picture-cards", title: "Picture cards", emoji: "🖼️", description: "Point, name, or choose a picture." },
  { id: "visual-schedule", title: "Visual schedule", emoji: "🗓️", description: "See what happens first, next, and last." },
  { id: "first-then", title: "First / Then", emoji: "➡️", description: "Make the next step easier to understand." },
  { id: "choice-board", title: "Choice board", emoji: "☝️", description: "Offer two or more clear choices." },
  { id: "gesture-prompts", title: "Gesture prompts", emoji: "🤲", description: "Pair simple movements with words." },
];

export type CommunicationBoardItem = { id: string; label: string; emoji: string; category: string };

export const CORE_WORD_CATEGORIES: Array<{ id: string; title: string; items: CommunicationBoardItem[] }> = [
  { id: "core", title: "Core words", items: [
    { id: "i", label: "I", emoji: "🙋", category: "core" }, { id: "want", label: "want", emoji: "🤲", category: "core" },
    { id: "more", label: "more", emoji: "➕", category: "core" }, { id: "go", label: "go", emoji: "➡️", category: "core" },
    { id: "stop", label: "stop", emoji: "🛑", category: "core" }, { id: "help", label: "help", emoji: "🆘", category: "core" },
    { id: "like", label: "like", emoji: "💛", category: "core" }, { id: "not", label: "not", emoji: "🚫", category: "core" },
  ] },
  { id: "people", title: "People", items: [
    { id: "me", label: "me", emoji: "🙂", category: "people" }, { id: "you", label: "you", emoji: "👋", category: "people" },
    { id: "friend", label: "friend", emoji: "🧒", category: "people" }, { id: "family", label: "family", emoji: "👨‍👩‍👧", category: "people" },
  ] },
  { id: "feelings", title: "Feelings", items: [
    { id: "happy", label: "happy", emoji: "😊", category: "feelings" }, { id: "sad", label: "sad", emoji: "😢", category: "feelings" },
    { id: "tired", label: "tired", emoji: "😴", category: "feelings" }, { id: "finished", label: "finished", emoji: "✅", category: "feelings" },
  ] },
  { id: "places", title: "Places", items: [
    { id: "home", label: "home", emoji: "🏠", category: "places" }, { id: "school", label: "school", emoji: "🎒", category: "places" },
    { id: "outside", label: "outside", emoji: "🌳", category: "places" }, { id: "bathroom", label: "bathroom", emoji: "🚻", category: "places" },
  ] },
];

export const COMMUNICATION_BOARD_CATEGORIES = CORE_WORD_CATEGORIES.map(({ id, title }) => ({ id, title }));

export function phraseText(items: CommunicationBoardItem[]) {
  return items.map((item) => item.label).join(" ");
}

export const COMMUNICATION_LEVELS: Array<{ id: CommunicationLevel; label: string; description: string }> = [
  { id: "single-words", label: "Single words", description: "Name or point to one idea." },
  { id: "two-word-phrases", label: "Two-word phrases", description: "Join two useful words together." },
  { id: "short-sentences", label: "Short sentences", description: "Share a short idea or request." },
  { id: "conversation-story", label: "Conversation or story", description: "Take a turn, answer, or tell what happened." },
];

const card = (id: string, label: string, emoji: string, prompt: string): PictureCard => ({ id, label, emoji, prompt });

export const INTEREST_PACKS: InterestPack[] = [
  { id: "vehicles", title: "Vehicles", emoji: "🚗", description: "Go, stop, and move with favorite vehicles.", cards: [card("car", "car", "🚗", "The car goes."), card("bus", "bus", "🚌", "I see a bus."), card("train", "train", "🚂", "The train is fast."), card("boat", "boat", "⛵", "The boat is on water.")] },
  { id: "animals", title: "Animals", emoji: "🐾", description: "Name, choose, and describe friendly animals.", cards: [card("cat", "cat", "🐱", "The cat is soft."), card("dog", "dog", "🐶", "I see a dog."), card("bird", "bird", "🐦", "The bird can fly."), card("fish", "fish", "🐟", "The fish can swim.")] },
  { id: "food", title: "Food", emoji: "🍎", description: "Practice requests and everyday food words.", cards: [card("apple", "apple", "🍎", "I want an apple."), card("banana", "banana", "🍌", "The banana is yellow."), card("toast", "toast", "🍞", "More toast, please."), card("water", "water", "💧", "I want water.")] },
  { id: "family", title: "Family", emoji: "👨‍👩‍👧", description: "Talk about people and caring routines.", cards: [card("mom", "mom", "👩", "Mom is here."), card("dad", "dad", "👨", "Dad can help."), card("baby", "baby", "👶", "The baby is happy."), card("hug", "hug", "🤗", "I want a hug.")] },
  { id: "playground", title: "Playground", emoji: "🛝", description: "Use action words while playing outside.", cards: [card("slide", "slide", "🛝", "I go down the slide."), card("swing", "swing", "🎠", "Push the swing."), card("ball", "ball", "⚽", "Throw the ball."), card("run", "run", "🏃", "I can run.")] },
  { id: "bedtime", title: "Bedtime", emoji: "🌙", description: "Make calming routines predictable.", cards: [card("bath", "bath", "🛁", "First, take a bath."), card("book", "book", "📖", "Read a book."), card("pajamas", "pajamas", "🧸", "Put on pajamas."), card("sleep", "sleep", "😴", "Time to sleep.")] },
  { id: "school", title: "School Routines", emoji: "🎒", description: "Practice useful words for getting ready and learning.", cards: [card("bag", "bag", "🎒", "My bag is ready."), card("pencil", "pencil", "✏️", "I need a pencil."), card("friend", "friend", "🧒", "I see my friend."), card("help", "help", "🙋", "I need help.")] },
];

export function communicationProgressKey(childId: string | null, packId: string, level: CommunicationLevel, cardId: string) {
  return `speechbuddy_communication:${childId ?? "guest"}:${packId}:${level}:${cardId}`;
}

export function communicationSelectionKey(childId: string | null) {
  return `speechbuddy_communication_selection:${childId ?? "guest"}`;
}

export function levelText(cardItem: PictureCard, level: CommunicationLevel) {
  if (level === "single-words") return cardItem.label;
  if (level === "two-word-phrases") return `${cardItem.label} please`;
  if (level === "short-sentences") return cardItem.prompt;
  return `Tell a little story about ${cardItem.label}.`;
}

export function nextCommunicationLevel(level: CommunicationLevel): CommunicationLevel | null {
  const index = COMMUNICATION_LEVELS.findIndex((item) => item.id === level);
  return index >= 0 && index < COMMUNICATION_LEVELS.length - 1 ? COMMUNICATION_LEVELS[index + 1].id : null;
}

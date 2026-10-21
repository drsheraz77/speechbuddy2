import targetSoundBankRaw from "@/data/target-sound-word-bank.json";

export const LOCAL_PRACTICE_STORAGE_KEY = "speechbuddy_local_practice_v1";
const RECORDING_DB = "speechbuddy-local-recordings";
const RECORDING_STORE = "recordings";
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export type WordPosition = "initial" | "medial" | "final" | "all";
export type PracticeLevel = "words" | "phrases" | "sentences";
export type ParentOutcome = "correct" | "approximate" | "not_produced" | "skipped";

/** Parent-selected future-practice word. This deliberately excludes recordings, transcripts, AI outputs, and scores. */
export type ParentFocusWord = {
  id: string;
  word: string;
  emoji: string;
  phoneme: string;
  position: Exclude<WordPosition, "all">;
  level: PracticeLevel;
  flaggedAt: string;
};

/** Parent-saved song-word note. Audio, source recording identifiers, and scores are deliberately excluded. */
export type ParentSongWordMatchNote = {
  id: string;
  songId: string;
  songTitle: string;
  songEmoji: string;
  expectedWord: string;
  transcribedWord: string;
  wordMatchStatus: "expected_word_transcribed" | "different_or_unclear_word_transcribed" | "no_clear_word_transcribed";
  savedAt: string;
};

export type TargetSelection = {
  phoneme: string;
  position: WordPosition;
  level: PracticeLevel;
};

export type LocalChildProfile = {
  id: string;
  firstName: string;
  ageBand: "under-3" | "3-4" | "5-6" | "7-8" | "9-plus";
  targets: TargetSelection[];
  sessionMinutes: 5 | 10 | 15;
  remoteSimilarityOptIn: boolean;
  /** Parent-controlled accessibility preferences stored only in local practice state. */
  calmPractice?: boolean;
  reducedCelebrations?: boolean;
  largeText?: boolean;
  highContrast?: boolean;
  simpleLanguage?: boolean;
  focusWords?: ParentFocusWord[];
  songWordMatchNotes?: ParentSongWordMatchNote[];
  celebratedAdvancedPackIds?: string[];
  createdAt: string;
};

export type LocalPracticeAttempt = {
  id: string;
  childId: string;
  sessionId: string;
  createdAt: string;
  phoneme: string;
  position: Exclude<WordPosition, "all">;
  word: string;
  emoji: string;
  level: PracticeLevel;
  outcome: ParentOutcome;
  recordingId?: string;
  durationSeconds: number;
  /** Parent-authorized one-time practice cue only; no child audio or transcript is retained. */
  similarityCue?: number;
};

/** Builds a parent-controlled note for a clinician without child names, recordings, transcripts, or automated scores. */
export function buildClinicianReviewNote(targets: TargetSelection[], attempts: LocalPracticeAttempt[]) {
  const targetSummary = targets.length
    ? targets.map((target) => `/${target.phoneme}/ (${target.position}, ${target.level})`).join(", ")
    : "No target sounds selected";
  const parentMarks = attempts.reduce<Record<ParentOutcome, number>>((totals, attempt) => {
    totals[attempt.outcome] += 1;
    return totals;
  }, { correct: 0, approximate: 0, not_produced: 0, skipped: 0 });
  const dates = Array.from(new Set(attempts.map((attempt) => dateKey(attempt.createdAt)))).sort();
  return [
    "SpeechBuddy parent-prepared practice note",
    "This note describes local practice only. It contains no recording, transcript, automated score, diagnosis, or child name.",
    `Selected targets: ${targetSummary}.`,
    `Parent-marked practice moments: ${attempts.length} across ${dates.length} local practice day${dates.length === 1 ? "" : "s"}.`,
    `Parent marks (not verified by SpeechBuddy): sounds right to me ${parentMarks.correct}; close ${parentMarks.approximate}; try again ${parentMarks.not_produced}; skipped ${parentMarks.skipped}.`,
    "Clinician review request: Please listen in person or to parent-controlled device playback, confirm the intended target and model, and advise the family before additional drill practice if accuracy is uncertain.",
  ].join("\n");
}

export type LocalPracticeState = {
  activeChildId: string | null;
  children: LocalChildProfile[];
  attempts: LocalPracticeAttempt[];
};

export type WordBankEntry = { word: string; emoji: string };
export type TargetSoundBankEntry = {
  phoneme: string;
  positions: Record<Exclude<WordPosition, "all">, WordBankEntry[]>;
  unavailable: Partial<Record<Exclude<WordPosition, "all">, string>>;
};

export const TARGET_SOUNDS = ["p", "b", "t", "d", "k", "g", "f", "v", "s", "z", "sh", "ch", "j", "l", "r", "th", "w", "y", "m", "n", "ng"];
export const targetSoundBank = targetSoundBankRaw as TargetSoundBankEntry[];
export const LOCAL_PRACTICE_STREAK_MILESTONES = [3, 7, 14, 30, 60, 100] as const;

export type AdvancedVocabularyPack = {
  id: string;
  title: string;
  description: string;
  unlockAtDays: number;
  entries: Array<WordBankEntry & { phoneme: string; position: Exclude<WordPosition, "all"> }>;
};

/** Optional enrichment packs. Core target-sound practice remains available at every streak level. */
export const ADVANCED_VOCABULARY_PACKS: AdvancedVocabularyPack[] = [
  { id: "curious-creatures", title: "Curious Creatures", description: "Animal words for playful extra practice.", unlockAtDays: 3, entries: [
    { word: "zebra", emoji: "🦓", phoneme: "z", position: "initial" }, { word: "dolphin", emoji: "🐬", phoneme: "d", position: "initial" }, { word: "penguin", emoji: "🐧", phoneme: "p", position: "initial" }, { word: "lizard", emoji: "🦎", phoneme: "l", position: "initial" }, { word: "giraffe", emoji: "🦒", phoneme: "j", position: "initial" }, { word: "kangaroo", emoji: "🦘", phoneme: "k", position: "initial" },
  ] },
  { id: "brave-builders", title: "Brave Builders", description: "Everyday build-and-make vocabulary for extra practice.", unlockAtDays: 7, entries: [
    { word: "bridge", emoji: "🌉", phoneme: "b", position: "initial" }, { word: "brick", emoji: "🧱", phoneme: "b", position: "initial" }, { word: "rocket", emoji: "🚀", phoneme: "r", position: "initial" }, { word: "ladder", emoji: "🪜", phoneme: "l", position: "initial" }, { word: "crane", emoji: "🏗️", phoneme: "k", position: "initial" }, { word: "window", emoji: "🪟", phoneme: "w", position: "initial" },
  ] },
  { id: "story-studio", title: "Story Studio", description: "Imaginative story words for optional challenge practice.", unlockAtDays: 14, entries: [
    { word: "treasure", emoji: "💎", phoneme: "t", position: "initial" }, { word: "castle", emoji: "🏰", phoneme: "k", position: "initial" }, { word: "rainbow", emoji: "🌈", phoneme: "r", position: "initial" }, { word: "dragon", emoji: "🐉", phoneme: "d", position: "initial" }, { word: "whisper", emoji: "🤫", phoneme: "w", position: "initial" }, { word: "magic", emoji: "🪄", phoneme: "m", position: "initial" },
  ] },
  { id: "science-safari", title: "Science Safari", description: "Big-curiosity words for optional enrichment practice.", unlockAtDays: 30, entries: [
    { word: "volcano", emoji: "🌋", phoneme: "v", position: "initial" }, { word: "magnet", emoji: "🧲", phoneme: "m", position: "initial" }, { word: "galaxy", emoji: "🌌", phoneme: "g", position: "initial" }, { word: "telescope", emoji: "🔭", phoneme: "t", position: "initial" }, { word: "satellite", emoji: "🛰️", phoneme: "s", position: "initial" }, { word: "planet", emoji: "🪐", phoneme: "p", position: "initial" },
  ] },
];

const emptyState: LocalPracticeState = { activeChildId: null, children: [], attempts: [] };

export function readLocalPracticeState(): LocalPracticeState {
  if (typeof window === "undefined") return emptyState;
  try {
    const parsed = JSON.parse(window.localStorage.getItem(LOCAL_PRACTICE_STORAGE_KEY) ?? "null");
    if (!parsed || !Array.isArray(parsed.children) || !Array.isArray(parsed.attempts)) return emptyState;
    return { activeChildId: parsed.activeChildId ?? null, children: parsed.children.map((child: LocalChildProfile) => ({ ...child, remoteSimilarityOptIn: child.remoteSimilarityOptIn === true, calmPractice: child.calmPractice === true, reducedCelebrations: child.reducedCelebrations === true, largeText: child.largeText === true, highContrast: child.highContrast === true, simpleLanguage: child.simpleLanguage === true, focusWords: Array.isArray(child.focusWords) ? child.focusWords.filter((word) => word && typeof word.word === "string" && typeof word.phoneme === "string" && typeof word.position === "string" && typeof word.level === "string").map((word) => ({ id: String(word.id), word: word.word, emoji: typeof word.emoji === "string" ? word.emoji : "⭐", phoneme: word.phoneme, position: word.position as Exclude<WordPosition, "all">, level: word.level as PracticeLevel, flaggedAt: typeof word.flaggedAt === "string" ? word.flaggedAt : new Date().toISOString() })) : [], songWordMatchNotes: Array.isArray(child.songWordMatchNotes) ? child.songWordMatchNotes.filter((note) => note && typeof note.songId === "string" && typeof note.songTitle === "string" && typeof note.expectedWord === "string" && typeof note.transcribedWord === "string" && typeof note.wordMatchStatus === "string").slice(-20).map((note) => ({ id: String(note.id), songId: note.songId, songTitle: note.songTitle, songEmoji: typeof note.songEmoji === "string" ? note.songEmoji : "🎵", expectedWord: note.expectedWord, transcribedWord: note.transcribedWord, wordMatchStatus: note.wordMatchStatus as ParentSongWordMatchNote["wordMatchStatus"], savedAt: typeof note.savedAt === "string" ? note.savedAt : new Date().toISOString() })) : [], celebratedAdvancedPackIds: Array.isArray(child.celebratedAdvancedPackIds) ? child.celebratedAdvancedPackIds : [] })), attempts: parsed.attempts };
  } catch {
    return emptyState;
  }
}

export function saveLocalPracticeState(next: LocalPracticeState) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(LOCAL_PRACTICE_STORAGE_KEY, JSON.stringify(next));
}

export function applyAccessibilityPreferences(state = readLocalPracticeState()) {
  if (typeof document === "undefined") return;
  const child = getActiveChild(state);
  document.documentElement.classList.toggle("a11y-large-text", child?.largeText === true);
  document.documentElement.classList.toggle("a11y-high-contrast", child?.highContrast === true);
  document.documentElement.classList.toggle("a11y-simple-language", child?.simpleLanguage === true);
  document.documentElement.dataset.accessibilityMode = child ? "parent-configured" : "default";
}

export function createChildProfile(input: Omit<LocalChildProfile, "id" | "createdAt">): LocalChildProfile {
  return { ...input, id: crypto.randomUUID(), createdAt: new Date().toISOString() };
}

export function getActiveChild(state = readLocalPracticeState()) {
  return state.children.find((child) => child.id === state.activeChildId) ?? state.children[0] ?? null;
}

export function wordsForTarget(target: TargetSelection): { entries: Array<WordBankEntry & { position: Exclude<WordPosition, "all"> }>; notice?: string } {
  const source = targetSoundBank.find((item) => item.phoneme === target.phoneme);
  if (!source) return { entries: [], notice: "This target is not available yet." };
  const positions: Exclude<WordPosition, "all">[] = target.position === "all" ? ["initial", "medial", "final"] : [target.position];
  const entries = positions.flatMap((position) => source.positions[position].map((entry) => ({ ...entry, position })));
  const notices = positions.map((position) => source.unavailable[position]).filter(Boolean);
  return { entries, notice: notices[0] };
}

/** Moves parent-starred local focus words to the start of compatible practice sets without changing content availability. */
export function prioritizeFocusWords<T extends { word: string; phoneme?: string; position: Exclude<WordPosition, "all"> }>(entries: T[], focusWords: ParentFocusWord[] = []) {
  const isFocus = (entry: T) => focusWords.some((focus) => focus.word === entry.word && focus.position === entry.position && (!entry.phoneme || focus.phoneme === entry.phoneme));
  return [...entries].sort((left, right) => Number(isFocus(right)) - Number(isFocus(left)));
}

export function advancedWordsForTarget(target: TargetSelection, localStreak: number) {
  return ADVANCED_VOCABULARY_PACKS
    .filter((pack) => localStreak >= pack.unlockAtDays)
    .flatMap((pack) => pack.entries.map((entry) => ({ ...entry, packTitle: pack.title })))
    .filter((entry) => entry.phoneme === target.phoneme && (target.position === "all" || entry.position === target.position));
}

export function nextAdvancedVocabularyPack(localStreak: number) {
  return ADVANCED_VOCABULARY_PACKS.find((pack) => localStreak < pack.unlockAtDays) ?? null;
}

export function advancedVocabularyUnlockProgress(localStreak: number) {
  const nextPack = nextAdvancedVocabularyPack(localStreak);
  if (!nextPack) return { nextPack: null, progressPercent: 100, daysRemaining: 0 };
  return {
    nextPack,
    progressPercent: Math.min(100, Math.round((localStreak / nextPack.unlockAtDays) * 100)),
    daysRemaining: Math.max(0, nextPack.unlockAtDays - localStreak),
  };
}

export function newlyUnlockedAdvancedPack(previousStreak: number, nextStreak: number, celebratedPackIds: string[] = []) {
  return ADVANCED_VOCABULARY_PACKS.find((pack) => previousStreak < pack.unlockAtDays && nextStreak >= pack.unlockAtDays && !celebratedPackIds.includes(pack.id)) ?? null;
}

export function applyLevel(word: string, level: PracticeLevel) {
  if (level === "phrases") return `I see a ${word}.`;
  if (level === "sentences") return `I can say ${word} clearly.`;
  return word;
}

export function accuracyForAttempts(attempts: LocalPracticeAttempt[]) {
  const marked = attempts.filter((attempt) => attempt.outcome !== "skipped");
  if (!marked.length) return null;
  return Math.round((marked.filter((attempt) => attempt.outcome === "correct").length / marked.length) * 100);
}

export function similarityCueForAttempts(attempts: LocalPracticeAttempt[]) {
  const cues = attempts.flatMap((attempt) => typeof attempt.similarityCue === "number" ? [attempt.similarityCue] : []);
  if (!cues.length) return null;
  return Math.round(cues.reduce((sum, cue) => sum + cue, 0) / cues.length);
}

export function practiceMinutesForAttempt(attempt: LocalPracticeAttempt) {
  return Math.max(1, Math.ceil(attempt.durationSeconds / 60));
}

export function weeklyPracticeSummary(attempts: LocalPracticeAttempt[], days = lastNDays(7)) {
  return days.map((day) => {
    const dayAttempts = attempts.filter((attempt) => dateKey(attempt.createdAt) === day);
    return {
      day,
      attempts: dayAttempts.length,
      minutes: dayAttempts.reduce((total, attempt) => total + practiceMinutesForAttempt(attempt), 0),
    };
  });
}

export function dateKey(date: Date | string) {
  return new Date(date).toISOString().slice(0, 10);
}

function previousUtcDateKey(day: string) {
  const date = new Date(`${day}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
}

/** Counts consecutive local-practice days ending today, or yesterday when today's practice has not started. */
export function localPracticeStreak(attempts: LocalPracticeAttempt[], now = new Date()) {
  const practicedDays = new Set(attempts.map((attempt) => dateKey(attempt.createdAt)));
  let cursor = dateKey(now);
  if (!practicedDays.has(cursor)) cursor = previousUtcDateKey(cursor);
  let streak = 0;
  while (practicedDays.has(cursor)) {
    streak += 1;
    cursor = previousUtcDateKey(cursor);
  }
  return streak;
}

export function localPracticeBadges(streak: number) {
  return LOCAL_PRACTICE_STREAK_MILESTONES.filter((milestone) => streak >= milestone);
}

export function lastNDays(days: number) {
  return Array.from({ length: days }, (_, offset) => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - (days - 1 - offset));
    return dateKey(date);
  });
}

export function gentleSupportNeeded(attempts: LocalPracticeAttempt[], phoneme: string) {
  const recent = attempts.filter((attempt) => attempt.phoneme === phoneme && attempt.outcome === "not_produced").slice(-6);
  return recent.length >= 5;
}

type StoredRecording = { id: string; createdAt: string; blob: Blob };

function openRecordingDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(RECORDING_DB, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(RECORDING_STORE, { keyPath: "id" });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveLocalRecording(blob: Blob) {
  const id = crypto.randomUUID();
  const db = await openRecordingDb();
  await new Promise<void>((resolve, reject) => {
    const request = db.transaction(RECORDING_STORE, "readwrite").objectStore(RECORDING_STORE).put({ id, createdAt: new Date().toISOString(), blob } satisfies StoredRecording);
    request.onsuccess = () => resolve(); request.onerror = () => reject(request.error);
  });
  db.close();
  return id;
}

export async function getLocalRecording(id: string) {
  const db = await openRecordingDb();
  const value = await new Promise<StoredRecording | undefined>((resolve, reject) => {
    const request = db.transaction(RECORDING_STORE, "readonly").objectStore(RECORDING_STORE).get(id);
    request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error);
  });
  db.close();
  return value?.blob ?? null;
}

export async function deleteAllLocalRecordings() {
  const db = await openRecordingDb();
  await new Promise<void>((resolve, reject) => {
    const request = db.transaction(RECORDING_STORE, "readwrite").objectStore(RECORDING_STORE).clear();
    request.onsuccess = () => resolve(); request.onerror = () => reject(request.error);
  });
  db.close();
}

export async function purgeExpiredLocalRecordings(now = Date.now()) {
  const db = await openRecordingDb();
  const all = await new Promise<StoredRecording[]>((resolve, reject) => {
    const request = db.transaction(RECORDING_STORE, "readonly").objectStore(RECORDING_STORE).getAll();
    request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error);
  });
  const expired = all.filter((recording) => now - new Date(recording.createdAt).getTime() > SEVEN_DAYS_MS);
  if (expired.length) {
    const store = db.transaction(RECORDING_STORE, "readwrite").objectStore(RECORDING_STORE);
    expired.forEach((recording) => store.delete(recording.id));
  }
  db.close();
  return expired.length;
}

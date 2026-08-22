import targetSoundBankRaw from "@/data/target-sound-word-bank.json";

export const LOCAL_PRACTICE_STORAGE_KEY = "speechbuddy_local_practice_v1";
const RECORDING_DB = "speechbuddy-local-recordings";
const RECORDING_STORE = "recordings";
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export type WordPosition = "initial" | "medial" | "final" | "all";
export type PracticeLevel = "words" | "phrases" | "sentences";
export type ParentOutcome = "correct" | "approximate" | "not_produced" | "skipped";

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

const emptyState: LocalPracticeState = { activeChildId: null, children: [], attempts: [] };

export function readLocalPracticeState(): LocalPracticeState {
  if (typeof window === "undefined") return emptyState;
  try {
    const parsed = JSON.parse(window.localStorage.getItem(LOCAL_PRACTICE_STORAGE_KEY) ?? "null");
    if (!parsed || !Array.isArray(parsed.children) || !Array.isArray(parsed.attempts)) return emptyState;
    return { activeChildId: parsed.activeChildId ?? null, children: parsed.children.map((child: LocalChildProfile) => ({ ...child, remoteSimilarityOptIn: child.remoteSimilarityOptIn === true })), attempts: parsed.attempts };
  } catch {
    return emptyState;
  }
}

export function saveLocalPracticeState(next: LocalPracticeState) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(LOCAL_PRACTICE_STORAGE_KEY, JSON.stringify(next));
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

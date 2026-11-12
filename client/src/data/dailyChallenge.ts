export type DailyChallenge = {
  id: string;
  exerciseKey: "rhyming" | "sentences" | "twisters" | "pictures";
  title: string;
  emoji: string;
  description: string;
  badgeTitle: string;
  badgeEmoji: string;
};

const DAILY_CHALLENGES: DailyChallenge[] = [
  { id: "daily-rhyme", exerciseKey: "rhyming", title: "Rhyme Time", emoji: "🎵", description: "Finish today’s Rhyming Pairs set.", badgeTitle: "Rhyme Time", badgeEmoji: "🎵" },
  { id: "daily-sentence", exerciseKey: "sentences", title: "Sentence Spark", emoji: "💬", description: "Finish today’s Sentence Repetition set.", badgeTitle: "Sentence Spark", badgeEmoji: "💬" },
  { id: "daily-twister", exerciseKey: "twisters", title: "Twister Trail", emoji: "🌀", description: "Finish today’s Tongue Twister set.", badgeTitle: "Twister Trail", badgeEmoji: "🌀" },
  { id: "daily-picture", exerciseKey: "pictures", title: "Picture Hunt", emoji: "🖼️", description: "Finish today’s Picture Naming set.", badgeTitle: "Picture Hunt", badgeEmoji: "🖼️" },
];

export type DailyChallengeState = { completedDates: string[]; badgeIds: string[] };
export const DAILY_CHALLENGE_STORAGE_PREFIX = "speechbuddy_daily_challenge_v1";

export function dateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function dailyChallengeForDate(date = new Date()): DailyChallenge {
  const dayNumber = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
  return DAILY_CHALLENGES[((dayNumber % DAILY_CHALLENGES.length) + DAILY_CHALLENGES.length) % DAILY_CHALLENGES.length]!;
}

export function dailyBadgeId(date = new Date()) {
  return `${dailyChallengeForDate(date).id}-${dateKey(date)}`;
}

export function dailyChallengeFromBadgeId(badgeId: string) {
  const challengeId = DAILY_CHALLENGES.find((challenge) => badgeId.startsWith(`${challenge.id}-`));
  return challengeId;
}

export function emptyDailyChallengeState(): DailyChallengeState {
  return { completedDates: [], badgeIds: [] };
}

export function readDailyChallengeState(scope: string): DailyChallengeState {
  if (typeof window === "undefined") return emptyDailyChallengeState();
  try {
    const parsed = JSON.parse(window.localStorage.getItem(`${DAILY_CHALLENGE_STORAGE_PREFIX}:${scope}`) ?? "null");
    return {
      completedDates: Array.isArray(parsed?.completedDates) ? parsed.completedDates.filter((value: unknown): value is string => typeof value === "string") : [],
      badgeIds: Array.isArray(parsed?.badgeIds) ? parsed.badgeIds.filter((value: unknown): value is string => typeof value === "string") : [],
    };
  } catch {
    return emptyDailyChallengeState();
  }
}

export function completeDailyChallenge(state: DailyChallengeState, date = new Date()): DailyChallengeState {
  const today = dateKey(date);
  const badge = dailyBadgeId(date);
  return {
    completedDates: state.completedDates.includes(today) ? state.completedDates : [...state.completedDates, today].slice(-90),
    badgeIds: state.badgeIds.includes(badge) ? state.badgeIds : [...state.badgeIds, badge].slice(-90),
  };
}

export function saveDailyChallengeState(scope: string, state: DailyChallengeState) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(`${DAILY_CHALLENGE_STORAGE_PREFIX}:${scope}`, JSON.stringify(state));
}

export function dailyChallengeIsComplete(state: DailyChallengeState, date = new Date()) {
  return state.completedDates.includes(dateKey(date));
}

export { DAILY_CHALLENGES };

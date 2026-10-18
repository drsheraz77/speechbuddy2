export type DailyPracticeMinutes = 5 | 10 | 15;

export type DailyPracticeActivity = {
  id: string;
  title: string;
  description: string;
  emoji: string;
  href: string;
  minutes: number;
  color: string;
};

export const DAILY_PRACTICE_ACTIVITIES: DailyPracticeActivity[] = [
  { id: "warm-up", title: "Warm-up words", description: "Choose a familiar word and get ready to practise.", emoji: "🌞", href: "/practice", minutes: 2, color: "from-amber-400 to-orange-500" },
  { id: "target-practice", title: "Target sound practice", description: "Try a small set of parent-selected words at a comfortable pace.", emoji: "🎤", href: "/practice", minutes: 3, color: "from-purple-500 to-pink-500" },
  { id: "story", title: "Story moment", description: "Listen, talk, and think through one short interactive story.", emoji: "📚", href: "/stories", minutes: 3, color: "from-indigo-500 to-violet-600" },
  { id: "lesson", title: "Guided lesson", description: "Practise one small language skill in three friendly steps.", emoji: "📘", href: "/lessons", minutes: 3, color: "from-cyan-400 to-blue-600" },
  { id: "song", title: "Sing and move", description: "Finish with a playful song or movement activity.", emoji: "🎵", href: "/video-modeling", minutes: 4, color: "from-yellow-400 to-orange-500" },
];

export function activitiesForMinutes(minutes: DailyPracticeMinutes) {
  const count = minutes === 5 ? 3 : minutes === 10 ? 4 : 5;
  return DAILY_PRACTICE_ACTIVITIES.slice(0, count).map((activity, index) => ({
    ...activity,
    minutes: minutes === 5 ? [1, 2, 2][index]! : minutes === 10 ? [2, 3, 3, 2][index]! : [3, 3, 3, 3, 3][index]!,
  }));
}

export function routineTotalMinutes(activities: DailyPracticeActivity[]) {
  return activities.reduce((total, activity) => total + activity.minutes, 0);
}

export function formatCountdown(totalSeconds: number) {
  const safeSeconds = Math.max(0, Math.round(totalSeconds));
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export function dailyPracticeStorageKey(childId: string | null) {
  return `speechbuddy_daily_practice_${childId ?? "guest"}`;
}

export function nextDailyPracticeStep(currentIndex: number, totalSteps: number) {
  return currentIndex + 1 < totalSteps ? currentIndex + 1 : null;
}

export function buildDailyPracticeCompletion(minutes: DailyPracticeMinutes, completedSteps: number, completedAt: string) {
  return { completedAt, completedSteps: Math.max(0, completedSteps), minutes };
}

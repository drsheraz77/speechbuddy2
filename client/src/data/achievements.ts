export type AchievementBadge = {
  id: string;
  emoji: string;
  title: string;
  description: string;
  kind: "streak" | "exercise" | "practice";
  requirement: string;
};

export const ACHIEVEMENT_BADGES: AchievementBadge[] = [
  { id: "streak-3", emoji: "🌱", title: "First Steps", description: "Practise on 3 different days.", kind: "streak", requirement: "3 practice days" },
  { id: "streak-7", emoji: "⭐", title: "One Week Wonder", description: "Keep a 7-day practice streak.", kind: "streak", requirement: "7 practice days" },
  { id: "streak-14", emoji: "🌟", title: "Two Week Champion", description: "Keep practising across 14 days.", kind: "streak", requirement: "14 practice days" },
  { id: "streak-30", emoji: "🏅", title: "Monthly Master", description: "Build a 30-day practice streak.", kind: "streak", requirement: "30 practice days" },
  { id: "exercise-rhyming", emoji: "🎵", title: "Rhyme Finder", description: "Finish the Rhyming Pairs set.", kind: "exercise", requirement: "Complete Rhyming Pairs" },
  { id: "exercise-sentences", emoji: "💬", title: "Sentence Star", description: "Finish the Sentence Repetition set.", kind: "exercise", requirement: "Complete Sentence Repetition" },
  { id: "exercise-twisters", emoji: "🌀", title: "Twister Explorer", description: "Finish the Tongue Twisters set.", kind: "exercise", requirement: "Complete Tongue Twisters" },
  { id: "exercise-pictures", emoji: "🖼️", title: "Picture Detective", description: "Finish the Picture Naming set.", kind: "exercise", requirement: "Complete Picture Naming" },
  { id: "practice-5", emoji: "🌈", title: "Practice Rainbow", description: "Collect 5 parent-marked local practice moments.", kind: "practice", requirement: "5 parent-marked moments" },
  { id: "practice-10", emoji: "🚀", title: "Practice Explorer", description: "Collect 10 parent-marked local practice moments.", kind: "practice", requirement: "10 parent-marked moments" },
];

export function earnedAchievementIds(params: { streak: number; completedExercises: string[]; practiceMoments: number }) {
  const ids = new Set<string>();
  for (const badge of ACHIEVEMENT_BADGES) {
    if (badge.kind === "streak" && params.streak >= Number(badge.id.replace("streak-", ""))) ids.add(badge.id);
    if (badge.kind === "exercise" && params.completedExercises.includes(badge.id.replace("exercise-", ""))) ids.add(badge.id);
    if (badge.id === "practice-5" && params.practiceMoments >= 5) ids.add(badge.id);
    if (badge.id === "practice-10" && params.practiceMoments >= 10) ids.add(badge.id);
  }
  return ids;
}

export function achievementPercent(earnedCount: number, total = ACHIEVEMENT_BADGES.length) {
  return total === 0 ? 0 : Math.round((earnedCount / total) * 100);
}
